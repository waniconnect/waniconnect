import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InteractionType, Role } from '../prisma/client';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { SetInteractionDto } from './dto/set-interaction.dto';
import {
  collectDirectProfileUserIds,
  interestSenderKindFromRole,
  normalizeProfileEmail,
  normalizeProfilePhone,
  pickLatestInterestForProfile,
  type InterestSenderKind,
} from './interaction-identity.util';
import { resolveCardPhotoUrl } from '../common/photo-visibility.util';
import {
  profileCardVerificationSelect,
  resolveProfileCardVerified,
} from '../profile/profile-verified.util';
import { getBlockedRelationshipProfileIds } from '../common/profile-block.util';
import { assertPhotoInterestQuotaForActor } from './photo-interest-quota';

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
          candidateEmail: true,
          candidatePhone: true,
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

    const relatedActorUserIds = targetProfile
      ? await this.resolveInterestActorUserIds(targetProfile)
      : [];

    const incomingInterestRows =
      relatedActorUserIds.length && actorProfile
        ? await this.prisma.profileInteraction.findMany({
            where: {
              actorUserId: { in: relatedActorUserIds },
              targetProfileId: actorProfile.id,
              type: InteractionType.INTEREST,
            },
            orderBy: { updatedAt: 'desc' },
            take: 8,
            select: {
              actorUserId: true,
              updatedAt: true,
              actorUser: { select: { role: true } },
            },
          })
        : [];

    const incomingDenied =
      relatedActorUserIds.length && actorProfile
        ? await this.prisma.profileInteraction.count({
            where: {
              actorUserId: { in: relatedActorUserIds },
              targetProfileId: actorProfile.id,
              type: DENY_INTERACTION,
            },
          })
        : 0;

    const hasDeny = activeInteractions.some((i) => i.type === DENY_INTERACTION);
    const hasSkip = activeInteractions.some((i) => i.type === InteractionType.SKIP);
    const latestIncoming = incomingInterestRows[0] ?? null;
    const hasIncoming = Boolean(latestIncoming);
    const interestReceivedFrom: InterestSenderKind | null =
      hasIncoming && !hasSkip
        ? interestSenderKindFromRole(latestIncoming?.actorUser?.role)
        : null;

    return {
      profileId,
      interestSent: activeInteractions.some((i) => i.type === InteractionType.INTEREST),
      // A newer incoming interest must surface even if the viewer previously denied.
      interestReceived: hasIncoming && !hasSkip,
      /** Who clicked Interest on their side: candidate self vs family (creator). */
      interestReceivedFrom,
      liked: activeInteractions.some((i) => i.type === InteractionType.LIKE),
      shortlisted: activeInteractions.some((i) => i.type === InteractionType.SHORTLIST),
      skipped: hasSkip,
      denied: hasDeny && !hasIncoming,
      interestDenied: incomingDenied > 0 && incomingInterestRows.length === 0,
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
        candidateEmail: true,
        candidatePhone: true,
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

    const actorProfileIdForBlock = await this.getActorProfileId(actor);
    const targetOwnerUserId = targetProfile.candidateUserId || targetProfile.createdByUserId;
    if (actorProfileIdForBlock && targetOwnerUserId) {
      const theyBlockedMe = await this.prisma.profileBlock.findUnique({
        where: {
          blockerUserId_blockedProfileId: {
            blockerUserId: targetOwnerUserId,
            blockedProfileId: actorProfileIdForBlock,
          },
        },
        select: { id: true },
      });
      if (theyBlockedMe) {
        throw new ForbiddenException('This profile is unavailable.');
      }
    }

    const relatedActorUserIds = await this.resolveInterestActorUserIds(targetProfile);
    const actorProfileId = actorProfileIdForBlock;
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

      if (actorProfileId && relatedActorUserIds.length) {
        const deletedIncoming = await this.prisma.profileInteraction.deleteMany({
          where: {
            actorUserId: { in: relatedActorUserIds },
            targetProfileId: actorProfileId,
            type: InteractionType.INTEREST,
          },
        });
        removedIncomingInterest = deletedIncoming.count > 0;
      }
    }

    // Deny closes the incoming request: drop their INTEREST on my profile(s).
    if (dto.type === DENY_INTERACTION && dto.active && actorProfileId && relatedActorUserIds.length) {
      const actorProfileIds = await this.getProfileIdsForUser(actor.userId);
      if (actorProfileIds.length) {
        const deletedIncoming = await this.prisma.profileInteraction.deleteMany({
          where: {
            actorUserId: { in: relatedActorUserIds },
            targetProfileId: { in: actorProfileIds },
            type: InteractionType.INTEREST,
          },
        });
        removedIncomingInterest = deletedIncoming.count > 0 || removedIncomingInterest;
      }
    }

    // New interest reopens the conversation: clear their prior DENY/SKIP on my profiles.
    if (dto.type === InteractionType.INTEREST && dto.active && relatedActorUserIds.length) {
      const actorProfileIds = await this.getProfileIdsForUser(actor.userId);
      if (actorProfileIds.length) {
        await this.prisma.profileInteraction.deleteMany({
          where: {
            actorUserId: { in: relatedActorUserIds },
            targetProfileId: { in: actorProfileIds },
            type: { in: [DENY_INTERACTION, InteractionType.SKIP] },
          },
        });
      }
    }

    if (dto.type === InteractionType.INTEREST && dto.active) {
      await assertPhotoInterestQuotaForActor(this.prisma, actor, profileId);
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
      const recipientUserIds = this.notificationsService
        .profileOwnerUserIds(targetProfile)
        .filter((id) => id !== actor.userId);
      if (dto.active) {
        for (const recipientUserId of recipientUserIds) {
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
        }
      } else {
        for (const recipientUserId of recipientUserIds) {
          await this.notificationsService.removeInteractionNotification({
            actor,
            recipientUserId,
            targetProfileId: profileId,
            type: dto.type,
          });
        }
      }
    }

    // When hiding with a pending incoming interest, treat it as a reset + denied-style signal for consistency.
    if (dto.type === InteractionType.SKIP && dto.active && removedIncomingInterest) {
      const recipientUserIds = this.notificationsService
        .profileOwnerUserIds(targetProfile)
        .filter((id) => id !== actor.userId);
      for (const recipientUserId of recipientUserIds) {
        await this.notificationsService.createInterestDeniedNotification({
          actor,
          recipientUserId,
          targetProfileId: profileId,
        });
      }
    }

    if (dto.type === DENY_INTERACTION) {
      const recipientUserIds = this.notificationsService
        .profileOwnerUserIds(targetProfile)
        .filter((id) => id !== actor.userId);
      if (dto.active) {
        await this.notificationsService.clearInterestReceivedFromProfile({
          recipientUserId: actor.userId,
          actorProfileId: profileId,
        });
        for (const recipientUserId of recipientUserIds) {
          await this.notificationsService.createInterestDeniedNotification({
            actor,
            recipientUserId,
            targetProfileId: profileId,
          });
        }
      } else {
        for (const recipientUserId of recipientUserIds) {
          await this.notificationsService.removeInterestDeniedNotification({
            actor,
            recipientUserId,
            targetProfileId: profileId,
          });
        }
      }
    }

    if (
      dto.type === InteractionType.INTEREST
      || (dto.type === InteractionType.SKIP && dto.active)
      || (dto.type === DENY_INTERACTION && dto.active)
    ) {
      await this.syncProfileMatchState(actor, profileId, {
        interestActive: dto.type === InteractionType.INTEREST ? dto.active : false,
        forceEnd: dto.type !== InteractionType.INTEREST || !dto.active,
      });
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
    const blockedIds = await getBlockedRelationshipProfileIds(this.prisma, actor.userId);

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
            select: {
              actorUserId: true,
              updatedAt: true,
              actorUser: { select: { role: true } },
            },
          })
        : Promise.resolve([] as Array<{
            actorUserId: string;
            updatedAt: Date;
            actorUser: { role: string };
          }>),
    ]);

    const outgoingIds = outgoing.map((row) => row.targetProfileId);
    const incomingUserIds = Array.from(new Set(incoming.map((row) => row.actorUserId)));

    const [outgoingProfiles, incomingProfiles, myResponses] = await Promise.all([
      outgoingIds.length
        ? this.prisma.profile.findMany({
            where: {
              id: { in: outgoingIds },
              verificationStatus: { not: 'REJECTED' },
            },
            select: this.pendingProfileSelect(),
          })
        : Promise.resolve([]),
      incomingUserIds.length
        ? this.prisma.profile.findMany({
            where: {
              verificationStatus: { not: 'REJECTED' },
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
      const latest = pickLatestInterestForProfile(incoming, profile);
      if (!latest) continue;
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

    const seenIncoming = new Set<string>();
    const received = incomingProfiles
      .map((profile) => {
        if (seenIncoming.has(profile.id)) return null;
        const latest = pickLatestInterestForProfile(incoming, profile);
        if (!latest) return null;
        const types = responseByTarget.get(profile.id) ?? new Set<InteractionType>();
        // Already accepted (mutual) or hidden → leave pending received.
        // Prior DENY must not hide a fresh incoming interest (re-open request).
        if (types.has(InteractionType.INTEREST) || types.has(InteractionType.SKIP)) {
          return null;
        }
        seenIncoming.add(profile.id);
        return this.mapPendingPerson(profile, {
          receivedAt: latest.updatedAt.toISOString(),
          interestSentBy: interestSenderKindFromRole(latest.actorUser?.role),
        });
      })
      .filter(Boolean);

    return { received, sent };
  }

  /**
   * My Matches: mutual INTEREST on both sides (chat unlocked).
   * Materializes rows in profile_matches and heals drift from interactions.
   */
  async listMyMatches(actor: AuthenticatedUser) {
    const actorProfileId = await this.getActorProfileId(actor);
    if (!actorProfileId) {
      return { items: [] as Array<Record<string, unknown>> };
    }

    const blockedIds = new Set(
      await getBlockedRelationshipProfileIds(this.prisma, actor.userId),
    );

    const mutualOtherProfileIds = await this.findMutualInterestProfileIds(actor, actorProfileId);
    await this.reconcileProfileMatches(actor.userId, actorProfileId, mutualOtherProfileIds);

    const matchRows = await this.prisma.profileMatch.findMany({
      where: {
        endedAt: null,
        OR: [{ profileLowId: actorProfileId }, { profileHighId: actorProfileId }],
      },
      orderBy: { matchedAt: 'desc' },
      take: 50,
      select: {
        id: true,
        matchedAt: true,
        profileLowId: true,
        profileHighId: true,
      },
    });

    const otherIds = matchRows
      .map((row) => (row.profileLowId === actorProfileId ? row.profileHighId : row.profileLowId))
      .filter((id) => !blockedIds.has(id));

    if (!otherIds.length) {
      return { items: [] as Array<Record<string, unknown>> };
    }

    const [profiles, myFlags] = await Promise.all([
      this.prisma.profile.findMany({
        where: {
          id: { in: otherIds },
          verificationStatus: { not: 'REJECTED' },
        },
        select: {
          ...this.pendingProfileSelect(),
          candidateUser: {
            select: {
              lastSeenAt: true,
              phoneVerified: true,
              emailVerified: true,
              settings: { select: { photoVisibility: true, showOnlineStatus: true } },
            },
          },
          createdByUser: {
            select: {
              lastSeenAt: true,
              phoneVerified: true,
              emailVerified: true,
              settings: { select: { photoVisibility: true, showOnlineStatus: true } },
            },
          },
        },
      }),
      this.prisma.profileInteraction.findMany({
        where: {
          actorUserId: actor.userId,
          targetProfileId: { in: otherIds },
          type: { in: [InteractionType.LIKE, InteractionType.SHORTLIST] },
        },
        select: { targetProfileId: true, type: true },
      }),
    ]);

    const flagsByProfile = new Map<string, Set<InteractionType>>();
    for (const row of myFlags) {
      const set = flagsByProfile.get(row.targetProfileId) ?? new Set<InteractionType>();
      set.add(row.type);
      flagsByProfile.set(row.targetProfileId, set);
    }

    const matchedAtByOther = new Map<string, Date>();
    const matchIdByOther = new Map<string, string>();
    for (const row of matchRows) {
      const otherId = row.profileLowId === actorProfileId ? row.profileHighId : row.profileLowId;
      matchedAtByOther.set(otherId, row.matchedAt);
      matchIdByOther.set(otherId, row.id);
    }

    const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
    const items = otherIds
      .map((profileId) => {
        const profile = profileById.get(profileId);
        const matchedAt = matchedAtByOther.get(profileId);
        if (!profile || !matchedAt) return null;
        const flags = flagsByProfile.get(profileId) ?? new Set<InteractionType>();
        const presenceUser =
          profile.candidateUserId && profile.candidateUser
            ? profile.candidateUser
            : profile.createdByUser;
        const photoVisibility = presenceUser?.settings?.photoVisibility || 'CANDIDATES';
        return {
          matchId: matchIdByOther.get(profileId) || null,
          profileId: profile.id,
          candidateUserId: profile.candidateUserId || null,
          name: profile.candidateFullName || 'Candidate',
          age: profile.candidateDateOfBirth
            ? Math.floor(
                (Date.now() - profile.candidateDateOfBirth.getTime()) /
                  (1000 * 60 * 60 * 24 * 365.25),
              )
            : null,
          location: profile.currentCity || profile.nativePlace || '',
          occupation: profile.occupation || '',
          companyName: this.pickCompanyName(profile),
          photo: resolveCardPhotoUrl(profile.photos, photoVisibility, 'CANDIDATE', false),
          photoVisibility,
          matchedAt: matchedAt.toISOString(),
          liked: flags.has(InteractionType.LIKE),
          shortlisted: flags.has(InteractionType.SHORTLIST),
          interestSent: true,
          lastSeenAt: presenceUser?.settings?.showOnlineStatus
            ? presenceUser.lastSeenAt?.toISOString() || null
            : null,
          showLastSeen: presenceUser?.settings?.showOnlineStatus ?? false,
          verified: resolveProfileCardVerified(profile, presenceUser),
        };
      })
      .filter(Boolean)
      .sort((a, b) => Date.parse(String(b!.matchedAt)) - Date.parse(String(a!.matchedAt)));

    return { items };
  }

  private async findMutualInterestProfileIds(
    actor: AuthenticatedUser,
    actorProfileId: string,
  ): Promise<string[]> {
    const [outgoing, incoming] = await Promise.all([
      this.prisma.profileInteraction.findMany({
        where: {
          actorUserId: actor.userId,
          type: InteractionType.INTEREST,
        },
        select: { targetProfileId: true },
      }),
      this.prisma.profileInteraction.findMany({
        where: {
          targetProfileId: actorProfileId,
          type: InteractionType.INTEREST,
        },
        select: { actorUserId: true },
      }),
    ]);

    if (!outgoing.length || !incoming.length) return [];

    const outgoingIds = outgoing.map((row) => row.targetProfileId);
    const incomingUserIds = new Set(incoming.map((row) => row.actorUserId));

    const profiles = await this.prisma.profile.findMany({
      where: {
        id: { in: outgoingIds },
        verificationStatus: { not: 'REJECTED' },
      },
      select: { id: true, candidateUserId: true, createdByUserId: true },
    });

    return profiles
      .filter((profile) => {
        const key = profile.candidateUserId || profile.createdByUserId;
        return Boolean(key && incomingUserIds.has(key));
      })
      .map((profile) => profile.id);
  }

  private async reconcileProfileMatches(
    actorUserId: string,
    actorProfileId: string,
    mutualOtherProfileIds: string[],
  ) {
    const mutualSet = new Set(mutualOtherProfileIds);

    for (const otherProfileId of mutualOtherProfileIds) {
      const { low, high } = this.canonicalMatchPair(actorProfileId, otherProfileId);
      await this.prisma.profileMatch.upsert({
        where: {
          profileLowId_profileHighId: {
            profileLowId: low,
            profileHighId: high,
          },
        },
        create: {
          profileLowId: low,
          profileHighId: high,
          matchedByUserId: actorUserId,
        },
        update: {
          endedAt: null,
          endedByUserId: null,
        },
      });
    }

    const existing = await this.prisma.profileMatch.findMany({
      where: {
        endedAt: null,
        OR: [{ profileLowId: actorProfileId }, { profileHighId: actorProfileId }],
      },
      select: { id: true, profileLowId: true, profileHighId: true },
    });

    const staleIds = existing
      .filter((row) => {
        const other = row.profileLowId === actorProfileId ? row.profileHighId : row.profileLowId;
        return !mutualSet.has(other);
      })
      .map((row) => row.id);

    if (staleIds.length) {
      await this.prisma.profileMatch.updateMany({
        where: { id: { in: staleIds } },
        data: { endedAt: new Date(), endedByUserId: actorUserId },
      });
    }
  }

  private async syncProfileMatchState(
    actor: AuthenticatedUser,
    otherProfileId: string,
    opts: { interestActive: boolean; forceEnd: boolean },
  ) {
    const actorProfileId = await this.getActorProfileId(actor);
    if (!actorProfileId || actorProfileId === otherProfileId) return;

    if (opts.forceEnd || !opts.interestActive) {
      const { low, high } = this.canonicalMatchPair(actorProfileId, otherProfileId);
      await this.prisma.profileMatch.updateMany({
        where: {
          profileLowId: low,
          profileHighId: high,
          endedAt: null,
        },
        data: {
          endedAt: new Date(),
          endedByUserId: actor.userId,
        },
      });
      return;
    }

    const mutual = await this.findMutualInterestProfileIds(actor, actorProfileId);
    if (!mutual.includes(otherProfileId)) return;

    const { low, high } = this.canonicalMatchPair(actorProfileId, otherProfileId);
    const existing = await this.prisma.profileMatch.findUnique({
      where: {
        profileLowId_profileHighId: {
          profileLowId: low,
          profileHighId: high,
        },
      },
      select: { endedAt: true },
    });
    const newlyMatched = !existing || existing.endedAt != null;

    await this.prisma.profileMatch.upsert({
      where: {
        profileLowId_profileHighId: {
          profileLowId: low,
          profileHighId: high,
        },
      },
      create: {
        profileLowId: low,
        profileHighId: high,
        matchedByUserId: actor.userId,
      },
      update: {
        endedAt: null,
        endedByUserId: null,
        matchedByUserId: actor.userId,
      },
    });

    if (newlyMatched) {
      await this.notificationsService.notifyMutualMatch({
        actorUserId: actor.userId,
        actorProfileId,
        otherProfileId,
      });
    }
  }

  private canonicalMatchPair(a: string, b: string) {
    return a < b ? { low: a, high: b } : { low: b, high: a };
  }

  private pickCompanyName(profile: { employments?: Array<{ companyName: string | null }> }): string {
    return String(profile.employments?.[0]?.companyName || '').trim();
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
      employments: {
        orderBy: [{ isCurrent: 'desc' as const }, { sortOrder: 'asc' as const }],
        take: 1,
        select: { companyName: true },
      },
      photos: {
        orderBy: [{ isPrimary: 'desc' as const }, { sortOrder: 'asc' as const }],
        take: 1,
        select: { url: true },
      },
      ...profileCardVerificationSelect(),
      candidateUser: {
        select: {
          lastSeenAt: true,
          phoneVerified: true,
          emailVerified: true,
          settings: { select: { photoVisibility: true, showOnlineStatus: true } },
        },
      },
      createdByUser: {
        select: {
          lastSeenAt: true,
          phoneVerified: true,
          emailVerified: true,
          settings: { select: { photoVisibility: true, showOnlineStatus: true } },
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
      employments?: Array<{ companyName: string | null }>;
      photos: Array<{ url: string | null }>;
      candidatePhoneVerified: boolean | null;
      candidateUser: {
        lastSeenAt: Date | null;
        phoneVerified: boolean | null;
        emailVerified: boolean | null;
        settings: { photoVisibility: string; showOnlineStatus: boolean } | null;
      } | null;
      createdByUser: {
        lastSeenAt: Date | null;
        phoneVerified: boolean | null;
        emailVerified: boolean | null;
        settings: { photoVisibility: string; showOnlineStatus: boolean } | null;
      } | null;
    },
    times: {
      sentAt?: string;
      receivedAt?: string;
      interestSentBy?: InterestSenderKind;
    },
  ) {
    const presenceUser =
      profile.candidateUserId && profile.candidateUser
        ? profile.candidateUser
        : profile.createdByUser;
    const photoVisibility = presenceUser?.settings?.photoVisibility || 'CANDIDATES';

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
      companyName: this.pickCompanyName(profile),
      photo: resolveCardPhotoUrl(profile.photos, photoVisibility, 'CANDIDATE', false),
      photoVisibility,
      lastSeenAt: presenceUser?.settings?.showOnlineStatus
        ? presenceUser.lastSeenAt?.toISOString() || null
        : null,
      showLastSeen: presenceUser?.settings?.showOnlineStatus ?? false,
      verified: resolveProfileCardVerified(profile, presenceUser),
      ...times,
    };
  }

  private async getProfileIdsForUser(userId: string): Promise<string[]> {
    const profiles = await this.prisma.profile.findMany({
      where: {
        OR: [{ candidateUserId: userId }, { createdByUserId: userId }],
      },
      select: { id: true },
      take: 20,
    });
    return profiles.map((row) => row.id);
  }

  private async resolveInterestActorUserIds(profile: {
    candidateUserId?: string | null;
    createdByUserId?: string | null;
    candidateEmail?: string | null;
    candidatePhone?: string | null;
  }): Promise<string[]> {
    const ids = new Set(collectDirectProfileUserIds(profile));
    const email = normalizeProfileEmail(profile.candidateEmail);
    const phone = normalizeProfilePhone(profile.candidatePhone);

    if (!email && !phone) {
      return [...ids];
    }

    const profileOr: Array<Record<string, unknown>> = [];
    if (email) {
      profileOr.push({ candidateEmail: { equals: email, mode: 'insensitive' } });
    }
    if (phone) {
      profileOr.push({ candidatePhone: phone });
      profileOr.push({ candidatePhone: `0${phone}` });
    }

    const [linkedProfiles, linkedUsers] = await Promise.all([
      this.prisma.profile.findMany({
        where: {
          OR: profileOr,
          candidateUserId: { not: null },
        },
        select: { candidateUserId: true },
        take: 20,
      }),
      this.prisma.user.findMany({
        where: {
          OR: [
            ...(email ? [{ email: { equals: email, mode: 'insensitive' as const } }] : []),
            ...(phone
              ? [{ phone: phone }, { phone: `0${phone}` }, { phone: `91${phone}` }]
              : []),
          ],
        },
        select: { id: true },
        take: 20,
      }),
    ]);

    for (const row of linkedProfiles) {
      if (row.candidateUserId) ids.add(row.candidateUserId);
    }
    for (const row of linkedUsers) {
      ids.add(row.id);
    }

    return [...ids];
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
