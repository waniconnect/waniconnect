import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InteractionType, Role } from '../prisma/client';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { SetInteractionDto } from './dto/set-interaction.dto';

const DENY_INTERACTION = 'DENY' as unknown as InteractionType;

@Injectable()
export class InteractionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async getProfileInteractionStatus(actor: AuthenticatedUser, profileId: string) {
    const [targetProfile, actorProfile] = await Promise.all([
      this.prisma.profile.findUnique({
        where: { id: profileId },
        select: {
          candidateUserId: true,
          createdByUserId: true,
        },
      }),
      actor.role === Role.CANDIDATE
        ? this.prisma.profile.findUnique({
            where: { candidateUserId: actor.userId },
            select: { id: true },
          })
        : this.prisma.profile.findFirst({
            where: { createdByUserId: actor.userId },
            orderBy: { createdAt: 'desc' },
            select: { id: true },
          }),
    ]);

    const activeInteractions = await this.prisma.profileInteraction.findMany({
      where: {
        actorUserId: actor.userId,
        targetProfileId: profileId,
        type: {
          in: [
            InteractionType.INTEREST,
            InteractionType.LIKE,
            InteractionType.SHORTLIST,
            InteractionType.SKIP,
            DENY_INTERACTION,
          ],
        },
      },
      select: { type: true },
    });

    const incomingInterest =
      targetProfile && actorProfile
        ? await this.prisma.profileInteraction.count({
            where: {
              actorUserId: targetProfile.candidateUserId || targetProfile.createdByUserId,
              targetProfileId: actorProfile.id,
              type: InteractionType.INTEREST,
            },
          })
        : 0;

    const incomingDenied =
      targetProfile && actorProfile
        ? await this.prisma.profileInteraction.count({
            where: {
              actorUserId: targetProfile.candidateUserId || targetProfile.createdByUserId,
              targetProfileId: actorProfile.id,
              type: DENY_INTERACTION,
            },
          })
        : 0;

    return {
      profileId,
      interestSent: activeInteractions.some((i) => i.type === InteractionType.INTEREST),
      interestReceived:
        incomingInterest > 0 &&
        !activeInteractions.some((i) => i.type === InteractionType.SKIP) &&
        !activeInteractions.some((i) => i.type === DENY_INTERACTION),
      liked: activeInteractions.some((i) => i.type === InteractionType.LIKE),
      shortlisted: activeInteractions.some((i) => i.type === InteractionType.SHORTLIST),
      skipped: activeInteractions.some((i) => i.type === InteractionType.SKIP),
      denied: activeInteractions.some((i) => i.type === DENY_INTERACTION),
      interestDenied: incomingDenied > 0 && incomingInterest === 0,
    };
  }

  async setProfileInteraction(
    actor: AuthenticatedUser,
    profileId: string,
    dto: SetInteractionDto,
  ) {
    const targetProfile = await this.prisma.profile.findUnique({
      where: { id: profileId },
      select: {
        id: true,
        createdByUserId: true,
        candidateUserId: true,
      },
    });

    if (!targetProfile) {
      throw new NotFoundException('Profile not found');
    }

    const isOwnProfile =
      (actor.role === Role.CREATOR && targetProfile.createdByUserId === actor.userId) ||
      (actor.role === Role.CANDIDATE && targetProfile.candidateUserId === actor.userId);

    if (isOwnProfile) {
      throw new ForbiddenException('You cannot interact with your own profile');
    }

    const blockRecord = await this.prisma.profileBlock.findUnique({
      where: {
        blockerUserId_blockedProfileId: {
          blockerUserId: actor.userId,
          blockedProfileId: profileId,
        },
      },
      select: { id: true },
    });

    if (blockRecord) {
      throw new ForbiddenException('This profile is blocked. Unblock to enable actions.');
    }

    const targetUserId = targetProfile.candidateUserId || targetProfile.createdByUserId;
    const actorProfileId = await this.getActorProfileId(actor);
    let removedIncomingInterest = false;

    if (dto.type === InteractionType.SKIP && dto.active) {
      await this.prisma.profileInteraction.deleteMany({
        where: {
          actorUserId: actor.userId,
          targetProfileId: profileId,
          type: {
            in: [InteractionType.INTEREST, InteractionType.LIKE, InteractionType.SHORTLIST, DENY_INTERACTION],
          },
        },
      });

      if (actorProfileId && targetUserId) {
        const deletedIncoming = await this.prisma.profileInteraction.deleteMany({
          where: {
            actorUserId: targetUserId,
            targetProfileId: actorProfileId,
            type: InteractionType.INTEREST,
          },
        });
        removedIncomingInterest = deletedIncoming.count > 0;
      }
    }

    if (dto.active) {
      // Keep response states mutually exclusive and avoid stale hidden/denied state.
      if (dto.type === DENY_INTERACTION) {
        await this.prisma.profileInteraction.deleteMany({
          where: {
            actorUserId: actor.userId,
            targetProfileId: profileId,
            type: InteractionType.SKIP,
          },
        });
      }

      if (dto.type === InteractionType.SKIP) {
        await this.prisma.profileInteraction.deleteMany({
          where: {
            actorUserId: actor.userId,
            targetProfileId: profileId,
            type: DENY_INTERACTION,
          },
        });
      }

      if (dto.type === InteractionType.INTEREST) {
        await this.prisma.profileInteraction.deleteMany({
          where: {
            actorUserId: actor.userId,
            targetProfileId: profileId,
            type: DENY_INTERACTION,
          },
        });
      }

      await this.prisma.profileInteraction.upsert({
        where: {
          actorUserId_targetProfileId_type: {
            actorUserId: actor.userId,
            targetProfileId: profileId,
            type: dto.type,
          },
        },
        create: {
          actorUserId: actor.userId,
          targetProfileId: profileId,
          type: dto.type,
        },
        update: {},
      });
    } else {
      await this.prisma.profileInteraction.deleteMany({
        where: {
          actorUserId: actor.userId,
          targetProfileId: profileId,
          type: dto.type,
        },
      });
    }

    // Only INTEREST notifies the other profile; LIKE/SHORTLIST/SKIP remain private.
    if (dto.type === InteractionType.INTEREST) {
      const recipientUserId = targetUserId;
      if (dto.active) {
        await this.notificationsService.removeInterestDeniedNotification({
          actor,
          recipientUserId,
          targetProfileId: profileId,
        });
        await this.notificationsService.syncInteractionNotification({
          actor,
          recipientUserId,
          targetProfileId: profileId,
          type: dto.type,
        });
      } else {
        await this.notificationsService.removeInteractionNotification({
          actor,
          recipientUserId,
          targetProfileId: profileId,
          type: dto.type,
        });
      }
    }

    // When hiding with a pending incoming interest, treat it as a reset + denied-style signal for consistency.
    if (dto.type === InteractionType.SKIP && dto.active && removedIncomingInterest && targetUserId) {
      await this.notificationsService.createInterestDeniedNotification({
        actor,
        recipientUserId: targetUserId,
        targetProfileId: profileId,
      });
    }

    if (dto.type === DENY_INTERACTION) {
      const recipientUserId = targetUserId;
      if (dto.active) {
        await this.notificationsService.createInterestDeniedNotification({
          actor,
          recipientUserId,
          targetProfileId: profileId,
        });
      } else {
        await this.notificationsService.removeInterestDeniedNotification({
          actor,
          recipientUserId,
          targetProfileId: profileId,
        });
      }
    }

    return this.getProfileInteractionStatus(actor, profileId);
  }

  private async getActorProfileId(actor: AuthenticatedUser): Promise<string | null> {
    if (actor.role === Role.CANDIDATE) {
      const profile = await this.prisma.profile.findUnique({
        where: { candidateUserId: actor.userId },
        select: { id: true },
      });
      return profile?.id || null;
    }

    const profile = await this.prisma.profile.findFirst({
      where: { createdByUserId: actor.userId },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });

    return profile?.id || null;
  }
}
