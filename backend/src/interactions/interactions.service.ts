import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InteractionType, Role } from '@prisma/client';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { SetInteractionDto } from './dto/set-interaction.dto';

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

    return {
      profileId,
      interestSent: activeInteractions.some((i) => i.type === InteractionType.INTEREST),
      interestReceived:
        incomingInterest > 0 &&
        !activeInteractions.some((i) => i.type === InteractionType.SKIP),
      liked: activeInteractions.some((i) => i.type === InteractionType.LIKE),
      shortlisted: activeInteractions.some((i) => i.type === InteractionType.SHORTLIST),
      skipped: activeInteractions.some((i) => i.type === InteractionType.SKIP),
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

    if (dto.active) {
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
      const recipientUserId = targetProfile.candidateUserId || targetProfile.createdByUserId;
      if (dto.active) {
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

    return this.getProfileInteractionStatus(actor, profileId);
  }
}
