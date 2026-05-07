import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BlocksService {
  constructor(private readonly prisma: PrismaService) {}

  async toggleBlock(actor: AuthenticatedUser, profileId: string) {
    const targetProfile = await this.prisma.profile.findUnique({
      where: { id: profileId },
      select: { id: true, createdByUserId: true, candidateUserId: true },
    });

    if (!targetProfile) {
      throw new NotFoundException('Profile not found');
    }

    const isOwnProfile =
      (actor.role === Role.CREATOR && targetProfile.createdByUserId === actor.userId) ||
      (actor.role === Role.CANDIDATE && targetProfile.candidateUserId === actor.userId);

    if (isOwnProfile) {
      throw new ForbiddenException('You cannot block your own profile');
    }

    const existing = await this.prisma.profileBlock.findUnique({
      where: {
        blockerUserId_blockedProfileId: {
          blockerUserId: actor.userId,
          blockedProfileId: profileId,
        },
      },
    });

    if (existing) {
      await this.prisma.profileBlock.delete({ where: { id: existing.id } });
      return { profileId, blocked: false };
    }

    await this.prisma.profileBlock.create({
      data: {
        blockerUserId: actor.userId,
        blockedProfileId: profileId,
      },
    });

    return { profileId, blocked: true };
  }

  async getBlockStatus(actor: AuthenticatedUser, profileId: string) {
    const block = await this.prisma.profileBlock.findUnique({
      where: {
        blockerUserId_blockedProfileId: {
          blockerUserId: actor.userId,
          blockedProfileId: profileId,
        },
      },
    });

    return { profileId, blocked: !!block };
  }
}
