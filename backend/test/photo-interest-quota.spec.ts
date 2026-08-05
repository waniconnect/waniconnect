import { ForbiddenException } from '@nestjs/common';
import { Role } from '../src/prisma/client';
import {
  FREE_INTERESTS_WITHOUT_PHOTO,
  PHOTO_REQUIRED_FOR_MORE_INTEREST,
  assertPhotoInterestQuota,
} from '../src/interactions/photo-interest-quota';

function makePrisma(overrides: Partial<{
  existing: unknown;
  photoCount: number;
  sentCount: number;
}> = {}) {
  const {
    existing = null,
    photoCount = 0,
    sentCount = FREE_INTERESTS_WITHOUT_PHOTO,
  } = overrides;
  return {
    profileInteraction: {
      findUnique: jest.fn().mockResolvedValue(existing),
      count: jest.fn().mockResolvedValue(sentCount),
    },
    profile: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'actor-profile',
        _count: { photos: photoCount },
      }),
      findFirst: jest.fn().mockResolvedValue({
        id: 'actor-profile',
        _count: { photos: photoCount },
      }),
    },
  } as any;
}

describe('assertPhotoInterestQuota', () => {
  it('allows interest when actor already has a photo', async () => {
    const prisma = makePrisma({ photoCount: 1, sentCount: 10 });
    await expect(assertPhotoInterestQuota({
      prisma,
      actorUserId: 'u1',
      actorRole: Role.CANDIDATE,
      targetProfileId: 'p2',
    })).resolves.toBeUndefined();
  });

  it('allows the first three interests without a photo', async () => {
    const prisma = makePrisma({ photoCount: 0, sentCount: 2 });
    await expect(assertPhotoInterestQuota({
      prisma,
      actorUserId: 'u1',
      actorRole: Role.CANDIDATE,
      targetProfileId: 'p2',
    })).resolves.toBeUndefined();
  });

  it('blocks the 4th new interest without a photo', async () => {
    const prisma = makePrisma({ photoCount: 0, sentCount: 3 });
    await expect(assertPhotoInterestQuota({
      prisma,
      actorUserId: 'u1',
      actorRole: Role.CREATOR,
      targetProfileId: 'p2',
    })).rejects.toBeInstanceOf(ForbiddenException);

    try {
      await assertPhotoInterestQuota({
        prisma,
        actorUserId: 'u1',
        actorRole: Role.CREATOR,
        targetProfileId: 'p2',
      });
    } catch (err: any) {
      expect(err.getResponse()).toEqual(expect.objectContaining({
        code: PHOTO_REQUIRED_FOR_MORE_INTEREST,
      }));
    }
  });

  it('allows re-sending interest to the same profile', async () => {
    const prisma = makePrisma({
      existing: { id: 'ix1' },
      photoCount: 0,
      sentCount: 5,
    });
    await expect(assertPhotoInterestQuota({
      prisma,
      actorUserId: 'u1',
      actorRole: Role.CANDIDATE,
      targetProfileId: 'p2',
    })).resolves.toBeUndefined();
    expect(prisma.profileInteraction.count).not.toHaveBeenCalled();
  });
});
