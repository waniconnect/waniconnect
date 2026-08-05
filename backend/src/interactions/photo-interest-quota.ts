import { ForbiddenException } from '@nestjs/common';
import { InteractionType, Role } from '../prisma/client';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { PrismaService } from '../prisma/prisma.service';

/** Structured API code — FE redirects to add photos. */
export const PHOTO_REQUIRED_FOR_MORE_INTEREST = 'PHOTO_REQUIRED_FOR_MORE_INTEREST';

/** How many INTEREST sends are allowed with zero profile photos. */
export const FREE_INTERESTS_WITHOUT_PHOTO = 3;

export const PHOTO_INTEREST_REDIRECT_PATH = '/profile/me/edit?step=2&tab=photos';

/**
 * Block a new INTEREST when the actor has no profile photo and already
 * sent INTEREST to `FREE_INTERESTS_WITHOUT_PHOTO` other profiles.
 * Re-sending / updating an existing INTEREST to the same target is allowed.
 * Applies to both CANDIDATE and CREATOR (photos on their acting profile).
 */
export async function assertPhotoInterestQuota(params: {
  prisma: PrismaService;
  actorUserId: string;
  actorRole: Role | string;
  targetProfileId: string;
}): Promise<void> {
  const { prisma, actorUserId, actorRole, targetProfileId } = params;

  const existing = await prisma.profileInteraction.findUnique({
    where: {
      actorUserId_targetProfileId_type: {
        actorUserId,
        targetProfileId,
        type: InteractionType.INTEREST,
      },
    },
    select: { id: true },
  });
  if (existing) return;

  const actorProfile =
    actorRole === Role.CANDIDATE
      ? await prisma.profile.findUnique({
          where: { candidateUserId: actorUserId },
          select: {
            id: true,
            _count: { select: { photos: true } },
          },
        })
      : await prisma.profile.findFirst({
          where: { createdByUserId: actorUserId },
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            _count: { select: { photos: true } },
          },
        });

  const photoCount = actorProfile?._count?.photos ?? 0;
  if (photoCount > 0) return;

  const sentCount = await prisma.profileInteraction.count({
    where: {
      actorUserId,
      type: InteractionType.INTEREST,
    },
  });

  if (sentCount >= FREE_INTERESTS_WITHOUT_PHOTO) {
    throw new ForbiddenException({
      code: PHOTO_REQUIRED_FOR_MORE_INTEREST,
      message:
        'You have sent interest to 3 profiles. Add a profile photo to continue sending interest.',
      redirectPath: PHOTO_INTEREST_REDIRECT_PATH,
      limit: FREE_INTERESTS_WITHOUT_PHOTO,
    });
  }
}

export async function assertPhotoInterestQuotaForActor(
  prisma: PrismaService,
  actor: AuthenticatedUser,
  targetProfileId: string,
): Promise<void> {
  await assertPhotoInterestQuota({
    prisma,
    actorUserId: actor.userId,
    actorRole: actor.role,
    targetProfileId,
  });
}
