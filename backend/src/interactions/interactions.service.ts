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

  /**
   * Pending hub: one-way interests only.
   * - received: people who sent interest to me (I have not accepted/denied/skipped yet)
   * - sent: interests I sent that are not mutual/accepted yet
   */
  async listPendingInterests(actor: AuthenticatedUser) {
    const actorProfileId = await this.getActorProfileId(actor);
    const blocked = await this.prisma.profileBlock.findMany({
      where: { blockerUserId: actor.userId },
      select: { blockedProfileId: true },
    });
    const blockedIds = blocked.map((row) => row.blockedProfileId);

    const [outgoing, incoming] = await Promise.all([
      this.prisma.profileInteraction.findMany({
        where: {
          actorUserId: actor.userId,
          type: InteractionType.INTEREST,
          ...(blockedIds.length ? { targetProfileId: { notIn: blockedIds } } : {}),
        },
        orderBy: { updatedAt: 'desc' },
        take: 50,
        select: { targetProfileId: true, updatedAt: true },
      }),
      actorProfileId
        ? this.prisma.profileInteraction.findMany({
            where: {
              targetProfileId: actorProfileId,
              type: InteractionType.INTEREST,
            },
            orderBy: { updatedAt: 'desc' },
            take: 50,
            select: { actorUserId: true, updatedAt: true },
          })
        : Promise.resolve([] as Array<{ actorUserId: string; updatedAt: Date }>),
    ]);

    const outgoingIds = outgoing.map((row) => row.targetProfileId);
    const incomingUserIds = Array.from(new Set(incoming.map((row) => row.actorUserId)));

    const [outgoingProfiles, incomingProfiles, myResponses] = await Promise.all([
      outgoingIds.length
        ? this.prisma.profile.findMany({
            where: {
              id: { in: outgoingIds },
              verificationStatus: 'APPROVED',
            },
            select: this.pendingProfileSelect(),
          })
        : Promise.resolve([]),
      incomingUserIds.length
        ? this.prisma.profile.findMany({
            where: {
              verificationStatus: 'APPROVED',
              OR: [
                { candidateUserId: { in: incomingUserIds } },
                { createdByUserId: { in: incomingUserIds } },
              ],
              ...(blockedIds.length ? { id: { notIn: blockedIds } } : {}),
            },
            select: this.pendingProfileSelect(),
          })
        : Promise.resolve([]),
      outgoingIds.length || incomingUserIds.length
        ? this.prisma.profileInteraction.findMany({
            where: {
              actorUserId: actor.userId,
              type: {
                in: [
                  InteractionType.INTEREST,
                  InteractionType.SKIP,
                  DENY_INTERACTION,
                ],
              },
            },
            select: { targetProfileId: true, type: true },
          })
        : Promise.resolve([] as Array<{ targetProfileId: string; type: InteractionType }>),
    ]);

    const responseByTarget = new Map<string, Set<InteractionType>>();
    for (const row of myResponses) {
      const set = responseByTarget.get(row.targetProfileId) ?? new Set<InteractionType>();
      set.add(row.type);
      responseByTarget.set(row.targetProfileId, set);
    }

    const outgoingById = new Map(outgoingProfiles.map((profile) => [profile.id, profile]));
    const sentAtById = new Map(outgoing.map((row) => [row.targetProfileId, row.updatedAt]));

    // Mutual = I sent + they sent → not "pending sent"
    const mutualProfileIds = new Set<string>();
    for (const profile of incomingProfiles) {
      const key = profile.candidateUserId || profile.createdByUserId;
      if (!key) continue;
      if (!incoming.some((row) => row.actorUserId === key)) continue;
      if (responseByTarget.get(profile.id)?.has(InteractionType.INTEREST)) {
        mutualProfileIds.add(profile.id);
      }
    }

    const sent = outgoing
      .map((row) => {
        const profile = outgoingById.get(row.targetProfileId);
        const sentAt = sentAtById.get(row.targetProfileId);
        if (!profile || !sentAt) return null;
        if (mutualProfileIds.has(profile.id)) return null;
        return this.mapPendingPerson(profile, { sentAt: sentAt.toISOString() });
      })
      .filter(Boolean);

    const receivedAtByUser = new Map<string, Date>();
    for (const row of incoming) {
      if (!receivedAtByUser.has(row.actorUserId)) {
        receivedAtByUser.set(row.actorUserId, row.updatedAt);
      }
    }

    const seenIncoming = new Set<string>();
    const received = incomingProfiles
      .map((profile) => {
        const key = profile.candidateUserId || profile.createdByUserId;
        if (!key || seenIncoming.has(profile.id)) return null;
        const receivedAt = receivedAtByUser.get(key);
        if (!receivedAt) return null;
        const types = responseByTarget.get(profile.id) ?? new Set<InteractionType>();
        // Already accepted (mutual), declined, or hidden → leave pending received
        if (
          types.has(InteractionType.INTEREST) ||
          types.has(InteractionType.SKIP) ||
          types.has(DENY_INTERACTION)
        ) {
          return null;
        }
        seenIncoming.add(profile.id);
        return this.mapPendingPerson(profile, { receivedAt: receivedAt.toISOString() });
      })
      .filter(Boolean);

    return { received, sent };
  }

  private pendingProfileSelect() {
    return {
      id: true,
      candidateUserId: true,
      createdByUserId: true,
      candidateFullName: true,
      candidateDateOfBirth: true,
      currentCity: true,
      nativePlace: true,
      occupation: true,
      photos: {
        orderBy: [{ isPrimary: 'desc' as const }, { sortOrder: 'asc' as const }],
        take: 1,
        select: { url: true },
      },
      candidatePhoneVerified: true,
      candidateUser: {
        select: {
          phoneVerified: true,
          emailVerified: true,
          settings: { select: { photoVisibility: true } },
        },
      },
      createdByUser: {
        select: {
          phoneVerified: true,
          emailVerified: true,
          settings: { select: { photoVisibility: true } },
        },
      },
    };
  }

  private mapPendingPerson(
    profile: {
      id: string;
      candidateUserId: string | null;
      createdByUserId: string | null;
      candidateFullName: string | null;
      candidateDateOfBirth: Date | null;
      currentCity: string | null;
      nativePlace: string | null;
      occupation: string | null;
      photos: Array<{ url: string | null }>;
      candidatePhoneVerified: boolean | null;
      candidateUser: {
        phoneVerified: boolean | null;
        emailVerified: boolean | null;
        settings: { photoVisibility: string } | null;
      } | null;
      createdByUser: {
        phoneVerified: boolean | null;
        emailVerified: boolean | null;
        settings: { photoVisibility: string } | null;
      } | null;
    },
    times: { sentAt?: string; receivedAt?: string },
  ) {
    const presenceUser =
      profile.candidateUserId && profile.candidateUser
        ? profile.candidateUser
        : profile.createdByUser;
    const photoVisibility = presenceUser?.settings?.photoVisibility || 'MATCHES';

    return {
      profileId: profile.id,
      candidateUserId: profile.candidateUserId || null,
      name: profile.candidateFullName || 'Candidate',
      age: profile.candidateDateOfBirth
        ? Math.floor(
            (Date.now() - profile.candidateDateOfBirth.getTime()) / (1000 * 60 * 60 * 24 * 365.25),
          )
        : null,
      location: profile.currentCity || profile.nativePlace || '',
      occupation: profile.occupation || '',
      photo: photoVisibility === 'NONE' ? '' : profile.photos[0]?.url || '',
      photoVisibility,
      verified: Boolean(
        presenceUser?.phoneVerified ||
          presenceUser?.emailVerified ||
          profile.candidatePhoneVerified,
      ),
      ...times,
    };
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
