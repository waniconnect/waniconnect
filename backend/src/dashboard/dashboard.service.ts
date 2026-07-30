import { Injectable } from '@nestjs/common';
import { InteractionType, InviteStatus, Prisma } from '../prisma/client';
import { Role } from '../auth/roles.enum';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { PrismaService } from '../prisma/prisma.service';
import { SearchService } from '../search/search.service';

const DENY_INTERACTION = 'DENY' as unknown as InteractionType;

type MatchItem = {
  id: string;
  candidateUserId: string | null;
  createdByUserId: string | null;
  name: string;
  createdAt: string | null;
  age: number | null;
  location: string;
  occupation: string;
  companyName?: string;
  height?: string;
  compatibility: number | null;
  photo: string;
  photoVisibility: string;
  lifestyle?: {
    diet: string;
    exercise: string;
    smoking: string;
    drinking: string;
  };
  familyType?: string;
  manglik?: string;
  hobbies?: string[];
  profileCompletion: number;
  mutualInterestsCount: number;
  verified: boolean;
  profileFor?: string;
  creatorRelation?: string;
  profileForOther?: string;
  managedByCommunity?: string | null;
  activeMinutes: number | null;
  liked: boolean;
  shortlisted?: boolean;
  interestSent: boolean;
  interestReceived?: boolean;
  denied?: boolean;
  skipped?: boolean;
  lastSeenAt: string | null;
  showLastSeen: boolean;
};

type PendingActionItem = {
  key: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaPath: string;
  priority: number;
};

type StatSignalItem = {
  trend: 'up' | 'down' | 'flat';
  deltaLabel: string;
  insight: string;
};

type ProfileVisitorItem = {
  profileId: string;
  name: string;
  age: number | null;
  location: string;
  occupation: string;
  companyName?: string;
  photo: string;
  viewedAt: string;
  weeklyViews: number;
  viewedMultipleTimes: boolean;
  badgeText: string;
  interestSent: boolean;
  shortlisted: boolean;
  photoVisibility: string;
  verified?: boolean;
  lastSeenAt?: string | null;
  showLastSeen?: boolean;
};

type CompatibilityHighlight = {
  label: string;
  value: string;
  positive: boolean;
};

type SuggestionsBlock = {
  todayBestMatches: MatchItem[];
  newThisWeek: MatchItem[];
  mostActiveNearby: MatchItem[];
  highlyCompatible: MatchItem[];
};

type ProfileAnalytics = {
  weeklyViews: number;
  interestAcceptanceRate: number;
  matchResponseRate: number;
  weekOverWeekLift: number;
  summary: string;
};

type MatchQuality = {
  highlyCompatibleMatches: number;
  qualityScore: number;
  summary: string;
};

type ActivityItem = {
  text: string;
  time: string;
  dot: string;
};

type CompletenessItem = {
  key: 'about' | 'photos' | 'personal' | 'career' | 'family';
  step: number;
  done: boolean;
};

type InterestRequestItem = {
  profileId: string;
  candidateUserId: string | null;
  name: string;
  age: number | null;
  location: string;
  occupation: string;
  companyName?: string;
  photo: string;
  receivedAt: string;
  photoVisibility: string;
  lastSeenAt: string | null;
  showLastSeen: boolean;
  verified?: boolean;
};

type AcceptedRequestItem = {
  profileId: string;
  candidateUserId: string | null;
  name: string;
  age: number | null;
  location: string;
  occupation: string;
  photo: string;
  acceptedAt: string;
  liked: boolean;
  shortlisted: boolean;
  lastSeenAt: string | null;
  showLastSeen: boolean;
  photoVisibility: string;
  verified?: boolean;
};

type ShortlistedProfileItem = {
  profileId: string;
  candidateUserId: string | null;
  name: string;
  age: number | null;
  location: string;
  occupation: string;
  companyName?: string;
  height: string;
  photo: string;
  shortlistedAt: string;
  interestSent: boolean;
  photoVisibility: string;
  lastSeenAt: string | null;
  showLastSeen: boolean;
  verified?: boolean;
};

type SentInterestProfileItem = {
  profileId: string;
  candidateUserId: string | null;
  name: string;
  age: number | null;
  location: string;
  occupation: string;
  companyName?: string;
  photo: string;
  sentAt: string;
  photoVisibility: string;
  lastSeenAt: string | null;
  showLastSeen: boolean;
  verified?: boolean;
};

type ViewerProfile = Prisma.ProfileGetPayload<{
  include: {
    photos: true;
    educations: true;
    employments: true;
    businesses: true;
    incomeSources: true;
    siblings: true;
    relatives: true;
    addresses: true;
    invite: true;
  };
}>;

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly searchService: SearchService,
  ) {}

  async getHomeData(actor: AuthenticatedUser) {
    const viewerProfile = await this.findViewerProfile(actor);
    const viewerProfileId = viewerProfile?.id ?? null;
    const blockedProfileIds = await this.getBlockedProfileIds(actor.userId);

    const [
      matchesResult,
      profileCount,
      profileViewsProxy,
      sentInterests,
      recentInteractions,
      interestRequests,
      acceptedRequests,
      shortlistedProfiles,
      sentInterestProfiles,
    ] = await Promise.all([
      this.searchService.getMatches(actor, { limit: 24 }),
      this.prisma.profile.count({
        where: {
          id: viewerProfileId ? { not: viewerProfileId } : undefined,
          AND: [
            {
              OR: [
                { candidateUser: { isNot: { settings: { is: { profileVisible: false } } } } },
                { candidateUser: { is: null } },
                { createdByUser: { isNot: { settings: { is: { profileVisible: false } } } } },
              ],
            },
				{
					OR: [
						{ candidateUser: { isNot: { settings: { is: { accountPaused: true } } } } },
						{ candidateUser: { is: null } },
						{ createdByUser: { isNot: { settings: { is: { accountPaused: true } } } } },
					],
				},
          ],
        },
      }),
      this.getProfileViewsProxy(actor, viewerProfileId),
      this.getSentInterestsCount(actor, viewerProfileId),
      this.getRecentInteractions(actor.userId),
      this.getIncomingInterestRequests(actor, viewerProfile, blockedProfileIds),
      this.getAcceptedInterestRequests(actor, viewerProfile, blockedProfileIds),
      this.getShortlistedProfiles(actor, blockedProfileIds),
      this.getSentInterestProfiles(actor, blockedProfileIds),
    ]);

    const dashboardMatches = (matchesResult.items || [])
      .filter((m) => !blockedProfileIds.includes(m.id) && !m.skipped)
      .map((m) => ({
      id: m.id,
      candidateUserId: m.candidateUserId || null,
      createdByUserId: m.createdByUserId || null,
      name: m.name,
      createdAt: m.createdAt ? this.toIsoString(new Date(m.createdAt)) : null,
      age: m.age,
      location: m.location,
      occupation: m.occupation,
      companyName: m.companyName || '',
      height: m.height || '',
      education: m.education || '',
      community: (m as { community?: string; caste?: string }).community
        || (m as { caste?: string }).caste
        || m.gotra
        || m.motherTongue
        || '',
      compatibility: m.compatibility,
      photo: m.photo,
      photoVisibility: m.photoVisibility || 'MATCHES',
      lifestyle: {
        diet: m.diet || '',
        exercise: m.exercise || '',
        smoking: m.smoking || '',
        drinking: m.drinking || '',
      },
      familyType: m.familyType || '',
      manglik: m.manglik || '',
      hobbies: Array.isArray(m.hobbies) ? m.hobbies : [],
      profileCompletion: this.estimateCandidateCompletion(m),
      mutualInterestsCount: this.countMutualInterests(viewerProfile, Array.isArray(m.hobbies) ? m.hobbies : []),
      verified: Boolean(m.verified),
      profileFor: m.profileFor || 'SELF',
      creatorRelation: m.creatorRelation || '',
      profileForOther: m.profileForOther || '',
      managedByCommunity: m.managedByCommunity || null,
      activeMinutes: m.lastSeenAt ? this.getMinutesSince(m.lastSeenAt) : null,
      liked: Boolean(m.liked),
      shortlisted: Boolean(m.shortlisted),
      interestSent: Boolean(m.interestSent),
      interestReceived: Boolean(m.interestReceived),
      denied: Boolean(m.denied),
      skipped: Boolean(m.skipped),
      lastSeenAt: m.lastSeenAt || null,
      showLastSeen: Boolean(m.showLastSeen),
      } as MatchItem));

    // Search already excludes mutual/accepted; keep suggestion lanes aligned.
    const acceptedProfileIds = new Set(acceptedRequests.map((a) => a.profileId));
    const suggestionMatches = dashboardMatches.filter((m) => !acceptedProfileIds.has(m.id));

    const recentMatches = suggestionMatches.slice(0, 3);
    const suggestions = this.buildDailySuggestions(suggestionMatches, viewerProfile);
    const compatibilityInsights = this.buildCompatibilityInsights(viewerProfile, suggestionMatches[0] || null);

    const profileScore = this.computeProfileScore(viewerProfile);
    const completeness = this.computeCompleteness(viewerProfile);
    const [profileVisitors, profileAnalytics] = await Promise.all([
      this.getProfileVisitors(viewerProfile, actor.userId),
      this.getProfileAnalytics(actor, viewerProfile),
    ]);
    const matchQuality = this.buildMatchQuality(dashboardMatches);
    const pendingActions = await this.buildPendingActions(actor, viewerProfile, completeness, interestRequests.length);
    const matchingGaps = this.getMatchingFieldGaps(viewerProfile);
    const creatorInvite = this.buildCreatorInviteSummary(actor, viewerProfile);
    const statSignals = this.buildStatSignals({
      profileViewsProxy,
      profileCount,
      sentInterests,
      profileScore,
      profileAnalytics,
      matchQuality,
    });
    const topCompatibilityToday = suggestionMatches
      .slice()
      .sort((a, b) => (b.compatibility ?? -1) - (a.compatibility ?? -1))
      .slice(0, 3);

    return {
      role: actor.role,
      stats: {
        profileViews: profileViewsProxy,
        totalMatches: matchesResult.total,
        interestsSent: sentInterests,
        profileScore,
      },
      totals: {
        searchableProfiles: profileCount,
      },
      recentMatches,
      suggestions,
      profileVisitors,
      compatibilityInsights,
      profileAnalytics,
      matchQuality,
      statSignals,
      pendingActions,
      matchingGaps,
      creatorInvite,
      topCompatibilityToday,
      interestRequests,
      acceptedRequests,
      shortlistedProfiles,
      sentInterestProfiles: sentInterestProfiles.filter(
        (item) => !acceptedRequests.some((accepted) => accepted.profileId === item.profileId),
      ),
      activities: this.buildActivities(actor.role, sentInterests, viewerProfile, recentInteractions),
      completeness,
    };
  }

  private primaryEmploymentSelect() {
    return {
      employments: {
        orderBy: [{ isCurrent: 'desc' as const }, { sortOrder: 'asc' as const }],
        take: 1,
        select: { companyName: true },
      },
    };
  }

  private pickCompanyName(profile: { employments?: Array<{ companyName: string | null }> }): string {
    return String(profile.employments?.[0]?.companyName || '').trim();
  }

  private async getSentInterestProfiles(
    actor: AuthenticatedUser,
    blockedProfileIds: string[],
  ): Promise<SentInterestProfileItem[]> {
    if (actor.role !== Role.CANDIDATE && actor.role !== Role.CREATOR) {
      return [];
    }

    const interests = await this.prisma.profileInteraction.findMany({
      where: {
        actorUserId: actor.userId,
        type: InteractionType.INTEREST,
        ...(blockedProfileIds.length
          ? { targetProfileId: { notIn: blockedProfileIds } }
          : {}),
      },
      orderBy: { updatedAt: 'desc' },
      take: 40,
      select: {
        targetProfileId: true,
        updatedAt: true,
      },
    });

    if (interests.length === 0) {
      return [];
    }

    const profileIds = interests.map((item) => item.targetProfileId);
    const sentAtById = new Map(interests.map((item) => [item.targetProfileId, item.updatedAt]));

    const profiles = await this.prisma.profile.findMany({
      where: {
        id: { in: profileIds },
        verificationStatus: 'APPROVED',
      },
      select: {
        id: true,
        candidateUserId: true,
        createdByUserId: true,
        candidateFullName: true,
        candidateDateOfBirth: true,
        currentCity: true,
        nativePlace: true,
        occupation: true,
        ...this.primaryEmploymentSelect(),
        photos: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
          take: 1,
          select: { url: true },
        },
        candidatePhoneVerified: true,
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
    });

    const profileById = new Map(profiles.map((profile) => [profile.id, profile]));

    return profileIds
      .map((profileId) => {
        const profile = profileById.get(profileId);
        const sentAt = sentAtById.get(profileId);
        if (!profile || !sentAt) {
          return null;
        }

        const presenceUser =
          profile.candidateUserId && profile.candidateUser
            ? profile.candidateUser
            : profile.createdByUser;

        return {
          profileId: profile.id,
          candidateUserId: profile.candidateUserId || null,
          name: profile.candidateFullName || 'Candidate',
          age: profile.candidateDateOfBirth
            ? Math.floor((Date.now() - profile.candidateDateOfBirth.getTime()) / (1000 * 60 * 60 * 24 * 365.25))
            : null,
          location: profile.currentCity || profile.nativePlace || '',
          occupation: profile.occupation || '',
          companyName: this.pickCompanyName(profile),
          photo: presenceUser?.settings?.photoVisibility === 'NONE'
            ? ''
            : profile.photos[0]?.url || '',
          sentAt: sentAt.toISOString(),
          photoVisibility: presenceUser?.settings?.photoVisibility || 'MATCHES',
          lastSeenAt: presenceUser?.settings?.showOnlineStatus
            ? this.toIsoString(presenceUser?.lastSeenAt)
            : null,
          showLastSeen: presenceUser?.settings?.showOnlineStatus ?? false,
          verified: Boolean(
            presenceUser?.phoneVerified ||
              presenceUser?.emailVerified ||
              profile.candidatePhoneVerified,
          ),
        } as SentInterestProfileItem;
      })
      .filter((item): item is SentInterestProfileItem => Boolean(item));
  }

  private async getShortlistedProfiles(
    actor: AuthenticatedUser,
    blockedProfileIds: string[],
  ): Promise<ShortlistedProfileItem[]> {
    if (actor.role !== Role.CANDIDATE && actor.role !== Role.CREATOR) {
      return [];
    }

    const shortlists = await this.prisma.profileInteraction.findMany({
      where: {
        actorUserId: actor.userId,
        type: InteractionType.SHORTLIST,
        ...(blockedProfileIds.length
          ? { targetProfileId: { notIn: blockedProfileIds } }
          : {}),
      },
      orderBy: { updatedAt: 'desc' },
      take: 40,
      select: {
        targetProfileId: true,
        updatedAt: true,
      },
    });

    if (shortlists.length === 0) {
      return [];
    }

    const profileIds = shortlists.map((item) => item.targetProfileId);
    const shortlistedAtById = new Map(shortlists.map((item) => [item.targetProfileId, item.updatedAt]));

    const [profiles, interestRows] = await Promise.all([
      this.prisma.profile.findMany({
        where: {
          id: { in: profileIds },
          verificationStatus: 'APPROVED',
        },
        select: {
          id: true,
          candidateUserId: true,
          createdByUserId: true,
          candidateFullName: true,
          candidateDateOfBirth: true,
          currentCity: true,
          nativePlace: true,
          occupation: true,
          height: true,
          ...this.primaryEmploymentSelect(),
          photos: {
            orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
            take: 1,
            select: { url: true },
          },
          candidatePhoneVerified: true,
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
          targetProfileId: { in: profileIds },
          type: InteractionType.INTEREST,
        },
        select: { targetProfileId: true },
      }),
    ]);

    const interestSentIds = new Set(interestRows.map((row) => row.targetProfileId));
    const profileById = new Map(profiles.map((profile) => [profile.id, profile]));

    return profileIds
      .map((profileId) => {
        const profile = profileById.get(profileId);
        const shortlistedAt = shortlistedAtById.get(profileId);
        if (!profile || !shortlistedAt) {
          return null;
        }

        const presenceUser =
          profile.candidateUserId && profile.candidateUser
            ? profile.candidateUser
            : profile.createdByUser;

        return {
          profileId: profile.id,
          candidateUserId: profile.candidateUserId || null,
          name: profile.candidateFullName || 'Candidate',
          age: profile.candidateDateOfBirth
            ? Math.floor((Date.now() - profile.candidateDateOfBirth.getTime()) / (1000 * 60 * 60 * 24 * 365.25))
            : null,
          location: profile.currentCity || profile.nativePlace || '',
          occupation: profile.occupation || '',
          companyName: this.pickCompanyName(profile),
          height: profile.height || '',
          photo: presenceUser?.settings?.photoVisibility === 'NONE'
            ? ''
            : profile.photos[0]?.url || '',
          shortlistedAt: shortlistedAt.toISOString(),
          interestSent: interestSentIds.has(profile.id),
          photoVisibility: presenceUser?.settings?.photoVisibility || 'MATCHES',
          lastSeenAt: presenceUser?.settings?.showOnlineStatus
            ? this.toIsoString(presenceUser?.lastSeenAt)
            : null,
          showLastSeen: presenceUser?.settings?.showOnlineStatus ?? false,
          verified: Boolean(
            presenceUser?.phoneVerified ||
              presenceUser?.emailVerified ||
              profile.candidatePhoneVerified,
          ),
        } as ShortlistedProfileItem;
      })
      .filter((item): item is ShortlistedProfileItem => Boolean(item))
      .slice(0, 24);
  }

  private async getAcceptedInterestRequests(
    actor: AuthenticatedUser,
    viewerProfile: ViewerProfile | null,
    blockedProfileIds: string[],
  ): Promise<AcceptedRequestItem[]> {
    if (actor.role !== Role.CANDIDATE || !viewerProfile) {
      return [];
    }

    const incoming = await this.prisma.profileInteraction.findMany({
      where: {
        targetProfileId: viewerProfile.id,
        type: InteractionType.INTEREST,
      },
      orderBy: { updatedAt: 'desc' },
      select: {
        actorUserId: true,
        updatedAt: true,
      },
    });

    if (incoming.length === 0) {
      return [];
    }

    const requesterUserIds = Array.from(new Set(incoming.map((item) => item.actorUserId)));

    const requesterProfiles = await this.prisma.profile.findMany({
      where: {
        verificationStatus: 'APPROVED',
        OR: [
          { candidateUserId: { in: requesterUserIds } },
          { createdByUserId: { in: requesterUserIds } },
        ],
        id: blockedProfileIds.length ? { notIn: blockedProfileIds } : undefined,
      },
      select: {
        id: true,
        candidateUserId: true,
        createdByUserId: true,
        candidateFullName: true,
        candidateDateOfBirth: true,
        currentCity: true,
        nativePlace: true,
        occupation: true,
        photos: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
          take: 1,
          select: { url: true },
        },
        candidatePhoneVerified: true,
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
    });

    if (requesterProfiles.length === 0) {
      return [];
    }

    const latestIncomingByUserId = new Map<string, Date>();
    for (const item of incoming) {
      if (!latestIncomingByUserId.has(item.actorUserId)) {
        latestIncomingByUserId.set(item.actorUserId, item.updatedAt);
      }
    }

    const viewerInteractions = await this.prisma.profileInteraction.findMany({
      where: {
        actorUserId: actor.userId,
        targetProfileId: { in: requesterProfiles.map((profile) => profile.id) },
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
      select: {
        targetProfileId: true,
        type: true,
      },
    });

    const interactionTypesByProfileId = new Map<string, Set<InteractionType>>();
    for (const interaction of viewerInteractions) {
      const existing = interactionTypesByProfileId.get(interaction.targetProfileId) ?? new Set<InteractionType>();
      existing.add(interaction.type);
      interactionTypesByProfileId.set(interaction.targetProfileId, existing);
    }

    return requesterProfiles
      .map((profile) => {
        const actorKey = profile.candidateUserId || profile.createdByUserId;
        if (!actorKey) {
          return null;
        }

        const acceptedAt = latestIncomingByUserId.get(actorKey)
          || (profile.candidateUserId ? latestIncomingByUserId.get(profile.candidateUserId) : undefined)
          || (profile.createdByUserId ? latestIncomingByUserId.get(profile.createdByUserId) : undefined);
        if (!acceptedAt) {
          return null;
        }

        const interactionTypes = interactionTypesByProfileId.get(profile.id) ?? new Set<InteractionType>();
        if (
          !interactionTypes.has(InteractionType.INTEREST) ||
          interactionTypes.has(InteractionType.SKIP) ||
          interactionTypes.has(DENY_INTERACTION)
        ) {
          return null;
        }

        const presenceUser =
          profile.candidateUserId && profile.candidateUser
            ? profile.candidateUser
            : profile.createdByUser;

        return {
          profileId: profile.id,
          candidateUserId: profile.candidateUserId || null,
          name: profile.candidateFullName || 'Candidate',
          age: profile.candidateDateOfBirth
            ? Math.floor((Date.now() - profile.candidateDateOfBirth.getTime()) / (1000 * 60 * 60 * 24 * 365.25))
            : null,
          location: profile.currentCity || profile.nativePlace || 'Location not set',
          occupation: profile.occupation || 'Not specified',
          photo: presenceUser?.settings?.photoVisibility === 'NONE'
            ? ''
            : profile.photos[0]?.url || '',
          acceptedAt: acceptedAt.toISOString(),
          liked: interactionTypes.has(InteractionType.LIKE),
          shortlisted: interactionTypes.has(InteractionType.SHORTLIST),
          photoVisibility: presenceUser?.settings?.photoVisibility || 'MATCHES',
          lastSeenAt: presenceUser?.settings?.showOnlineStatus
            ? this.toIsoString(presenceUser?.lastSeenAt)
            : null,
          showLastSeen: presenceUser?.settings?.showOnlineStatus ?? false,
          verified: Boolean(
            presenceUser?.phoneVerified ||
              presenceUser?.emailVerified ||
              profile.candidatePhoneVerified,
          ),
        } as AcceptedRequestItem;
      })
      .filter((item): item is AcceptedRequestItem => Boolean(item))
      .sort((a, b) => Date.parse(b.acceptedAt) - Date.parse(a.acceptedAt))
      .slice(0, 24);
  }

  private async getIncomingInterestRequests(
    actor: AuthenticatedUser,
    viewerProfile: ViewerProfile | null,
    blockedProfileIds: string[],
  ): Promise<InterestRequestItem[]> {
    if (actor.role !== Role.CANDIDATE || !viewerProfile) {
      return [];
    }

    // Fetch a wide window first — response filters run later, so an early take
    // can hide still-pending requests behind already answered ones.
    const incoming = await this.prisma.profileInteraction.findMany({
      where: {
        targetProfileId: viewerProfile.id,
        type: InteractionType.INTEREST,
      },
      orderBy: { updatedAt: 'desc' },
      take: 100,
      select: {
        actorUserId: true,
        updatedAt: true,
      },
    });

    if (incoming.length === 0) {
      return [];
    }

    const requesterUserIds = Array.from(new Set(incoming.map((item) => item.actorUserId)));

    // Do NOT filter by profileVisible here — if they sent interest, always show them.
    const requesterProfiles = await this.prisma.profile.findMany({
      where: {
        verificationStatus: 'APPROVED',
        OR: [
          { candidateUserId: { in: requesterUserIds } },
          { createdByUserId: { in: requesterUserIds } },
        ],
        id: blockedProfileIds.length ? { notIn: blockedProfileIds } : undefined,
      },
      select: {
        id: true,
        candidateUserId: true,
        createdByUserId: true,
        candidateFullName: true,
        candidateDateOfBirth: true,
        currentCity: true,
        nativePlace: true,
        occupation: true,
        ...this.primaryEmploymentSelect(),
        photos: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
          take: 1,
          select: { url: true },
        },
        candidatePhoneVerified: true,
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
    });

    const profileByUserId = new Map<string, (typeof requesterProfiles)[number]>();
    for (const profile of requesterProfiles) {
      if (profile.candidateUserId) {
        profileByUserId.set(profile.candidateUserId, profile);
      }
      // Prefer candidate-owned mapping; only fall back to creator link if needed.
      if (profile.createdByUserId && !profileByUserId.has(profile.createdByUserId)) {
        profileByUserId.set(profile.createdByUserId, profile);
      }
    }

    const viewerResponses = requesterProfiles.length
      ? await this.prisma.profileInteraction.findMany({
          where: {
            actorUserId: actor.userId,
            targetProfileId: { in: requesterProfiles.map((profile) => profile.id) },
            type: { in: [InteractionType.INTEREST, InteractionType.SKIP, DENY_INTERACTION] },
          },
          select: { targetProfileId: true, type: true },
        })
      : [];

    const responseTypesByProfileId = new Map<string, Set<InteractionType>>();
    for (const response of viewerResponses) {
      const existing = responseTypesByProfileId.get(response.targetProfileId) ?? new Set<InteractionType>();
      existing.add(response.type);
      responseTypesByProfileId.set(response.targetProfileId, existing);
    }

    const seenProfileIds = new Set<string>();

    return incoming
      .map((item) => {
        const requesterProfile = profileByUserId.get(item.actorUserId);
        if (!requesterProfile || seenProfileIds.has(requesterProfile.id)) {
          return null;
        }

        const viewerResponseTypes = responseTypesByProfileId.get(requesterProfile.id) ?? new Set<InteractionType>();
        // Pending = they sent INTEREST and you have not accepted / denied / hidden yet.
        if (
          viewerResponseTypes.has(InteractionType.INTEREST) ||
          viewerResponseTypes.has(InteractionType.SKIP) ||
          viewerResponseTypes.has(DENY_INTERACTION)
        ) {
          return null;
        }

        seenProfileIds.add(requesterProfile.id);
        const presenceUser =
          requesterProfile.candidateUserId && requesterProfile.candidateUser
            ? requesterProfile.candidateUser
            : requesterProfile.createdByUser;

        return {
          profileId: requesterProfile.id,
          candidateUserId: requesterProfile.candidateUserId || null,
          name: requesterProfile.candidateFullName || 'Candidate',
          age: requesterProfile.candidateDateOfBirth
            ? Math.floor((Date.now() - requesterProfile.candidateDateOfBirth.getTime()) / (1000 * 60 * 60 * 24 * 365.25))
            : null,
          location: requesterProfile.currentCity || requesterProfile.nativePlace || 'Location not set',
          occupation: requesterProfile.occupation || 'Not specified',
          companyName: this.pickCompanyName(requesterProfile),
          photo: presenceUser?.settings?.photoVisibility === 'ALL'
            ? requesterProfile.photos[0]?.url || ''
            : '',
          receivedAt: item.updatedAt.toISOString(),
          photoVisibility: presenceUser?.settings?.photoVisibility || 'MATCHES',
          lastSeenAt: presenceUser?.settings?.showOnlineStatus
            ? this.toIsoString(presenceUser?.lastSeenAt)
            : null,
          showLastSeen: presenceUser?.settings?.showOnlineStatus ?? false,
          verified: Boolean(
            presenceUser?.phoneVerified ||
              presenceUser?.emailVerified ||
              requesterProfile.candidatePhoneVerified,
          ),
        } as InterestRequestItem;
      })
      .filter((item): item is InterestRequestItem => Boolean(item))
      .slice(0, 24);
  }

  private toIsoString(value: Date | null | undefined): string | null {
    if (!(value instanceof Date)) {
      return null;
    }
    return value.toISOString();
  }

  private async getBlockedProfileIds(actorUserId: string): Promise<string[]> {
    const blocks = await this.prisma.profileBlock.findMany({
      where: { blockerUserId: actorUserId },
      select: { blockedProfileId: true },
    });

    return blocks.map((item) => item.blockedProfileId);
  }

  private async getRecentInteractions(actorUserId: string) {
    return this.prisma.profileInteraction.findMany({
      where: { actorUserId },
      orderBy: { updatedAt: 'desc' },
      take: 4,
      include: {
        targetProfile: {
          select: {
            candidateFullName: true,
          },
        },
      },
    });
  }

  private async findViewerProfile(actor: AuthenticatedUser): Promise<ViewerProfile | null> {
    if (actor.role === Role.CANDIDATE) {
      return this.prisma.profile.findUnique({
        where: { candidateUserId: actor.userId },
        include: this.viewerProfileInclude,
      });
    }

    if (actor.role === Role.CREATOR) {
      return this.prisma.profile.findFirst({
        where: { createdByUserId: actor.userId },
        orderBy: { createdAt: 'desc' },
        include: this.viewerProfileInclude,
      });
    }

    return null;
  }

  private async getProfileViewsProxy(actor: AuthenticatedUser, viewerProfileId: string | null): Promise<number> {
    if (actor.role === Role.ADMIN || actor.role === Role.STAFF) {
      return this.prisma.profile.count();
    }

    const matches = await this.searchService.search(actor, { limit: 1, page: 1 });
    if (matches.total > 0) {
      return matches.total;
    }

    return this.prisma.profile.count({
      where: viewerProfileId ? { id: { not: viewerProfileId } } : undefined,
    });
  }

  private async getSentInterestsCount(actor: AuthenticatedUser, viewerProfileId: string | null): Promise<number> {
    if (actor.role === Role.CREATOR) {
      return this.prisma.profileInvite.count({
        where: {
          senderId: actor.userId,
          status: InviteStatus.PENDING,
        },
      });
    }

    if (actor.role === Role.CANDIDATE) {
      return this.prisma.profileInteraction.count({
        where: {
          actorUserId: actor.userId,
          type: InteractionType.INTEREST,
        },
      });
    }

    return 0;
  }

  private get viewerProfileInclude() {
    return {
      photos: true,
      educations: true,
      employments: true,
      businesses: true,
      incomeSources: true,
      siblings: true,
      relatives: true,
      addresses: true,
      invite: true,
    };
  }

  private getMatchingFieldGaps(profile: ViewerProfile | null): string[] {
    if (!profile) return [];
    const missing: string[] = [];
    if (!profile.community) missing.push('community');
    if (
      !profile.currentCountry
      || (profile.currentCountry === 'Other' && !String(profile.currentCountryOther || '').trim())
    ) {
      missing.push('currentResidence');
    } else if (
      !profile.currentCity
      || (profile.currentCity === 'Other' && !String(profile.currentCityOther || '').trim())
    ) {
      missing.push('currentResidence');
    }
    if (!String(profile.birthName || '').trim()) missing.push('birthName');
    if (
      !String(profile.birthPlace || '').trim()
      || profile.birthLatitude == null
      || profile.birthLongitude == null
      || !Number.isFinite(Number(profile.birthLatitude))
      || !Number.isFinite(Number(profile.birthLongitude))
    ) {
      missing.push('birthPlace');
    }
    if (!/^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/.test(String(profile.birthTime || ''))) {
      missing.push('birthTime');
    }
    if (!Array.isArray(profile.photos) || profile.photos.length === 0) {
      missing.push('photo');
    }
    return missing;
  }

  private buildCreatorInviteSummary(
    actor: AuthenticatedUser,
    profile: ViewerProfile | null,
  ): {
    profileId: string;
    candidateName: string;
    inviteEmail: string | null;
    status: string;
    expiresAt: string | null;
    lastSentAt: string | null;
    isClaimed: boolean;
  } | null {
    if (actor.role !== Role.CREATOR || !profile) return null;

    // Only surface invite UI while the candidate has not claimed yet.
    // Once claimed (live candidateUserId), Home stays quiet — no "has joined" strip.
    const effectivelyClaimed = Boolean(profile.isClaimed && profile.candidateUserId);
    if (effectivelyClaimed) {
      return null;
    }

    const invite = profile.invite;
    let status = invite?.status || 'PENDING';
    if (status === InviteStatus.ACCEPTED) {
      status = 'PENDING';
    }
    if (invite?.expiresAt && invite.expiresAt <= new Date() && status === InviteStatus.PENDING) {
      status = 'EXPIRED';
    }

    return {
      profileId: profile.id,
      candidateName: profile.candidateFullName || 'Candidate',
      inviteEmail: invite?.inviteEmail || profile.candidateEmail || null,
      status,
      expiresAt: invite?.expiresAt ? this.toIsoString(invite.expiresAt) : null,
      lastSentAt: invite?.lastSentAt
        ? this.toIsoString(invite.lastSentAt)
        : (invite?.createdAt ? this.toIsoString(invite.createdAt) : null),
      isClaimed: false,
    };
  }

  private computeProfileScore(profile: ViewerProfile | null): number {
    if (!profile) {
      return 0;
    }

    const items = this.computeCompleteness(profile);
    const done = items.filter((item) => item.done).length;
    return Math.round((done / items.length) * 100);
  }

  private computeCompleteness(profile: ViewerProfile | null): CompletenessItem[] {
    if (!profile) {
      return [
        { key: 'about', step: 1, done: false },
        { key: 'photos', step: 2, done: false },
        { key: 'personal', step: 2, done: false },
        { key: 'career', step: 3, done: false },
        { key: 'family', step: 4, done: false },
      ];
    }

    const aboutDone = Boolean(
      profile.about &&
      (profile.currentCity || profile.nativePlace) &&
      (profile.maritalStatus || profile.community || profile.motherTongue),
    );
    const personalDone = Boolean(
      profile.height ||
      profile.complexion ||
      profile.diet ||
      profile.exercise ||
      profile.hobbies.length ||
      profile.languagesKnown.length,
    );
    const careerDone = Boolean(
      profile.employmentStatus ||
      profile.occupation ||
      profile.annualIncome ||
      profile.educations.length ||
      profile.employments.length ||
      profile.businesses.length ||
      profile.incomeSources.length,
    );
    const familyDone = Boolean(
      profile.familyType ||
      profile.fatherName ||
      profile.motherName ||
      profile.siblings.length ||
      profile.relatives.length ||
      profile.addresses.length,
    );

    return [
      { key: 'about', step: 1, done: aboutDone },
      { key: 'photos', step: 2, done: profile.photos.length > 0 },
      { key: 'personal', step: 2, done: personalDone },
      { key: 'career', step: 3, done: careerDone },
      { key: 'family', step: 4, done: familyDone },
    ];
  }

  private getRollingWeekStart(daysBack = 7): Date {
    return new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000);
  }

  private isMissingProfileVisitsTableError(error: unknown): boolean {
    const err = error as { code?: string; meta?: { code?: string; message?: string } };
    if (err?.code !== 'P2010') {
      return false;
    }
    const dbCode = err?.meta?.code;
    const dbMessage = (err?.meta?.message || '').toLowerCase();
    return dbCode === '42P01' || dbMessage.includes('profile_visits') || dbMessage.includes('does not exist');
  }

  private async getProfileVisitors(
    viewerProfile: ViewerProfile | null,
    actorUserId: string,
  ): Promise<ProfileVisitorItem[]> {
    if (!viewerProfile) {
      return [];
    }

    const thisWeekStart = this.getRollingWeekStart(7);
    let recentViewerGroups: Array<{ viewerUserId: string; lastViewedAt: Date }> = [];
    let weeklyViewerGroups: Array<{ viewerUserId: string; weeklyViews: number }> = [];

    try {
      [recentViewerGroups, weeklyViewerGroups] = await Promise.all([
        this.prisma.$queryRaw<Array<{ viewerUserId: string; lastViewedAt: Date }>>`
          SELECT "viewerUserId", MAX("viewedAt") AS "lastViewedAt"
          FROM "profile_visits"
          WHERE "targetProfileId" = ${viewerProfile.id}
          GROUP BY "viewerUserId"
          ORDER BY "lastViewedAt" DESC
          LIMIT 6
        `,
        this.prisma.$queryRaw<Array<{ viewerUserId: string; weeklyViews: number }>>`
          SELECT "viewerUserId", COUNT(*)::int AS "weeklyViews"
          FROM "profile_visits"
          WHERE "targetProfileId" = ${viewerProfile.id}
            AND "viewedAt" >= ${thisWeekStart}
          GROUP BY "viewerUserId"
        `,
      ]);
    } catch (error) {
      if (this.isMissingProfileVisitsTableError(error)) {
        return [];
      }
      throw error;
    }

    if (recentViewerGroups.length === 0) {
      return [];
    }

    const viewerIds = recentViewerGroups.map((item) => item.viewerUserId);
    const weeklyCounts = new Map(weeklyViewerGroups.map((item) => [item.viewerUserId, Number(item.weeklyViews)]));

    const visitorProfiles = await this.prisma.profile.findMany({
      where: {
        verificationStatus: 'APPROVED',
        OR: [
          { candidateUserId: { in: viewerIds } },
          { createdByUserId: { in: viewerIds } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        createdByUserId: true,
        candidateUserId: true,
        candidateFullName: true,
        candidateDateOfBirth: true,
        currentCity: true,
        nativePlace: true,
        occupation: true,
        ...this.primaryEmploymentSelect(),
        candidatePhoneVerified: true,
        photos: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
          take: 1,
          select: { url: true },
        },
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
    });

    const visitorProfileByUserId = new Map<string, (typeof visitorProfiles)[number]>();
    for (const profile of visitorProfiles) {
      const key = profile.candidateUserId || profile.createdByUserId;
      if (key && !visitorProfileByUserId.has(key)) {
        visitorProfileByUserId.set(key, profile);
      }
    }

    const visitorProfileIds = visitorProfiles.map((profile) => profile.id);
    const flagRows = visitorProfileIds.length
      ? await this.prisma.profileInteraction.findMany({
          where: {
            actorUserId,
            targetProfileId: { in: visitorProfileIds },
            type: { in: [InteractionType.INTEREST, InteractionType.SHORTLIST] },
          },
          select: { targetProfileId: true, type: true },
        })
      : [];

    const interestSentIds = new Set<string>();
    const shortlistedIds = new Set<string>();
    for (const row of flagRows) {
      if (row.type === InteractionType.INTEREST) interestSentIds.add(row.targetProfileId);
      if (row.type === InteractionType.SHORTLIST) shortlistedIds.add(row.targetProfileId);
    }

    return recentViewerGroups
      .map((item) => {
        const profile = visitorProfileByUserId.get(item.viewerUserId);
        const viewedAt = item.lastViewedAt;
        if (!profile || !viewedAt) {
          return null;
        }

        const weeklyViews = weeklyCounts.get(item.viewerUserId) ?? 0;
        const presenceUser =
          profile.candidateUserId && profile.candidateUser
            ? profile.candidateUser
            : profile.createdByUser;
        const photoVisibility = presenceUser?.settings?.photoVisibility || 'MATCHES';

        return {
          profileId: profile.id,
          name: profile.candidateFullName || 'Profile visitor',
          age: profile.candidateDateOfBirth
            ? Math.floor((Date.now() - profile.candidateDateOfBirth.getTime()) / (1000 * 60 * 60 * 24 * 365.25))
            : null,
          location: profile.currentCity || profile.nativePlace || 'Location not set',
          occupation: profile.occupation || '',
          companyName: this.pickCompanyName(profile),
          photo: photoVisibility === 'NONE' ? '' : profile.photos[0]?.url || '',
          viewedAt: viewedAt.toISOString(),
          weeklyViews,
          viewedMultipleTimes: weeklyViews > 1,
          badgeText: weeklyViews > 1 ? `Viewed ${weeklyViews} times this week` : 'Viewed this week',
          interestSent: interestSentIds.has(profile.id),
          shortlisted: shortlistedIds.has(profile.id),
          photoVisibility,
          lastSeenAt: presenceUser?.settings?.showOnlineStatus
            ? this.toIsoString(presenceUser?.lastSeenAt)
            : null,
          showLastSeen: presenceUser?.settings?.showOnlineStatus ?? false,
          verified: Boolean(
            presenceUser?.phoneVerified ||
              presenceUser?.emailVerified ||
              profile.candidatePhoneVerified,
          ),
        } as ProfileVisitorItem;
      })
      .filter((item): item is ProfileVisitorItem => Boolean(item));
  }

  private async getProfileAnalytics(actor: AuthenticatedUser, viewerProfile: ViewerProfile | null): Promise<ProfileAnalytics> {
    if (!viewerProfile) {
      return {
        weeklyViews: 0,
        interestAcceptanceRate: 0,
        matchResponseRate: 0,
        weekOverWeekLift: 0,
        summary: 'Complete your profile to unlock analytics.',
      };
    }

    const thisWeekStart = this.getRollingWeekStart(7);
    const prevWeekStart = this.getRollingWeekStart(14);

    let viewsThisWeekRows: Array<{ count: number }> = [];
    let viewsPrevWeekRows: Array<{ count: number }> = [];
    const incomingInterests = await this.prisma.profileInteraction.findMany({
      where: {
        targetProfileId: viewerProfile.id,
        type: InteractionType.INTEREST,
        updatedAt: { gte: thisWeekStart },
      },
      select: { actorUserId: true },
    });

    try {
      [viewsThisWeekRows, viewsPrevWeekRows] = await Promise.all([
        this.prisma.$queryRaw<Array<{ count: number }>>`
          SELECT COUNT(*)::int AS "count"
          FROM "profile_visits"
          WHERE "targetProfileId" = ${viewerProfile.id}
            AND "viewedAt" >= ${thisWeekStart}
        `,
        this.prisma.$queryRaw<Array<{ count: number }>>`
          SELECT COUNT(*)::int AS "count"
          FROM "profile_visits"
          WHERE "targetProfileId" = ${viewerProfile.id}
            AND "viewedAt" >= ${prevWeekStart}
            AND "viewedAt" < ${thisWeekStart}
        `,
      ]);
    } catch (error) {
      if (!this.isMissingProfileVisitsTableError(error)) {
        throw error;
      }
    }

    const viewsThisWeek = Number(viewsThisWeekRows[0]?.count ?? 0);
    const viewsPrevWeek = Number(viewsPrevWeekRows[0]?.count ?? 0);

    const requesterUserIds = Array.from(new Set(incomingInterests.map((item) => item.actorUserId)));
    let targetProfileIds: string[] = [];
    if (requesterUserIds.length > 0) {
      const requesterProfiles = await this.prisma.profile.findMany({
        where: {
          candidateUserId: { in: requesterUserIds },
          verificationStatus: 'APPROVED',
        },
        select: { id: true },
      });
      targetProfileIds = requesterProfiles.map((item) => item.id);
    }

    const viewerResponses = targetProfileIds.length
      ? await this.prisma.profileInteraction.findMany({
          where: {
            actorUserId: actor.userId,
            targetProfileId: { in: targetProfileIds },
            type: { in: [InteractionType.INTEREST, InteractionType.SKIP, DENY_INTERACTION] },
          },
          select: { targetProfileId: true, type: true },
        })
      : [];

    const respondedProfiles = new Set(viewerResponses.map((item) => item.targetProfileId));
    const acceptedProfiles = new Set(
      viewerResponses
        .filter((item) => item.type === InteractionType.INTEREST)
        .map((item) => item.targetProfileId),
    );

    const incomingCount = targetProfileIds.length;
    const responseRate = incomingCount ? Math.round((respondedProfiles.size / incomingCount) * 100) : 0;
    const acceptanceRate = incomingCount ? Math.round((acceptedProfiles.size / incomingCount) * 100) : 0;
    const weekOverWeekLift =
      viewsPrevWeek > 0
        ? Math.round(((viewsThisWeek - viewsPrevWeek) / viewsPrevWeek) * 100)
        : viewsThisWeek > 0
        ? 100
        : 0;

    const performanceDirection = weekOverWeekLift >= 0 ? 'better' : 'lower';
    const summary =
      viewsThisWeek > 0
        ? `Your profile performed ${Math.abs(weekOverWeekLift)}% ${performanceDirection} this week`
        : 'You have no profile views this week yet';

    return {
      weeklyViews: viewsThisWeek,
      interestAcceptanceRate: acceptanceRate,
      matchResponseRate: responseRate,
      weekOverWeekLift,
      summary,
    };
  }

  private buildCompatibilityInsights(viewerProfile: ViewerProfile | null, topMatch: MatchItem | null): CompatibilityHighlight[] {
    if (!viewerProfile || !topMatch) {
      return [
        { label: 'Lifestyle compatibility', value: 'Add lifestyle details to unlock', positive: false },
        { label: 'Health insight', value: 'Add habits to improve matching accuracy', positive: false },
      ];
    }

    const lifestyleSignals = [
      { a: viewerProfile.diet, b: topMatch.lifestyle?.diet },
      { a: viewerProfile.exercise, b: topMatch.lifestyle?.exercise },
      { a: viewerProfile.smoking, b: topMatch.lifestyle?.smoking },
      { a: viewerProfile.drinking, b: topMatch.lifestyle?.drinking },
    ];

    const comparableLifestyle = lifestyleSignals.filter((item) => item.a && item.b).length;
    const matchingLifestyle = lifestyleSignals.filter(
      (item) => item.a && item.b && String(item.a).toLowerCase() === String(item.b).toLowerCase(),
    ).length;
    const lifestylePercent = comparableLifestyle
      ? Math.round((matchingLifestyle / comparableLifestyle) * 100)
      : (topMatch.compatibility ?? 70);

    const sharedInterests = Array.isArray(topMatch.hobbies)
      ? topMatch.hobbies.filter((interest) => viewerProfile.hobbies.includes(interest)).length
      : 0;

    const similarFamilyPreference = Boolean(
      viewerProfile.familyType &&
      topMatch.familyType &&
      viewerProfile.familyType.toLowerCase() === topMatch.familyType.toLowerCase(),
    );

    const kundaliScore =
      viewerProfile.manglik && topMatch.manglik
        ? viewerProfile.manglik.toLowerCase() === topMatch.manglik.toLowerCase()
          ? 88
          : 64
        : Math.max(60, (topMatch.compatibility ?? 72) - 12);

    return [
      { label: 'Kundali score', value: `${kundaliScore}% signal alignment`, positive: kundaliScore >= 70 },
      { label: 'Lifestyle compatibility', value: `${lifestylePercent}% lifestyle match`, positive: lifestylePercent >= 75 },
      {
        label: 'Health insight',
        value: matchingLifestyle >= 2 ? 'Healthy habit alignment looks strong' : 'Lifestyle details differ in key areas',
        positive: matchingLifestyle >= 2,
      },
      {
        label: 'Shared interests',
        value: sharedInterests > 0 ? `${sharedInterests} common interests found` : 'Discover more shared interests',
        positive: sharedInterests > 0,
      },
      {
        label: 'Family preference',
        value: similarFamilyPreference ? 'Similar family preferences' : 'Different family preferences',
        positive: similarFamilyPreference,
      },
    ];
  }

  private buildDailySuggestions(matches: MatchItem[], viewerProfile: ViewerProfile | null): SuggestionsBlock {
    const thisWeekStart = this.getRollingWeekStart(7);
    const viewerCity = (viewerProfile?.currentCity || '').toLowerCase();

    const todayBestMatches = [...matches]
      .sort((a, b) => (b.compatibility ?? -1) - (a.compatibility ?? -1))
      .slice(0, 1);

    const newThisWeek = matches
      .filter((item) => item.createdAt && Date.parse(item.createdAt) >= thisWeekStart.getTime())
      .sort((a, b) => Date.parse(b.createdAt || '0') - Date.parse(a.createdAt || '0'))
      .slice(0, 3);

    const mostActiveNearby = matches
      .filter((item) => {
        if (!item.showLastSeen || !item.lastSeenAt) {
          return false;
        }
        if (!viewerCity) {
          return true;
        }
        return item.location.toLowerCase().includes(viewerCity);
      })
      .sort((a, b) => Date.parse(b.lastSeenAt || '0') - Date.parse(a.lastSeenAt || '0'))
      .slice(0, 3);

    const highlyCompatible = matches
      .filter((item) => (item.compatibility ?? 0) >= 85)
      .sort((a, b) => (b.compatibility ?? -1) - (a.compatibility ?? -1))
      .slice(0, 3);

    return {
      todayBestMatches,
      newThisWeek,
      mostActiveNearby,
      highlyCompatible,
    };
  }

  private buildMatchQuality(matches: MatchItem[]): MatchQuality {
    if (matches.length === 0) {
      return {
        highlyCompatibleMatches: 0,
        qualityScore: 0,
        summary: 'No matches available yet',
      };
    }

    const highlyCompatibleMatches = matches.filter((item) => (item.compatibility ?? 0) >= 85).length;
    const qualityBase = matches.slice(0, 10).filter((item) => item.compatibility != null);
    const qualityScore = qualityBase.length
      ? Math.round(
          qualityBase.reduce((sum, item) => sum + (item.compatibility ?? 0), 0) / qualityBase.length,
        )
      : 0;

    return {
      highlyCompatibleMatches,
      qualityScore,
      summary: `You have ${highlyCompatibleMatches} highly compatible matches`,
    };
  }

  private estimateCandidateCompletion(match: Record<string, unknown>): number {
    const checkpoints = [
      Boolean(match.name),
      Boolean(match.photo),
      Boolean(match.location),
      Boolean(match.occupation),
      Boolean(match.diet),
      Boolean(match.exercise),
      Array.isArray(match.hobbies) && match.hobbies.length > 0,
      Boolean(match.familyType),
      Boolean(match.manglik),
    ];
    const done = checkpoints.filter(Boolean).length;
    return Math.max(45, Math.round((done / checkpoints.length) * 100));
  }

  private countMutualInterests(viewerProfile: ViewerProfile | null, candidateHobbies: string[]): number {
    if (!viewerProfile?.hobbies?.length || !candidateHobbies.length) {
      return 0;
    }
    const viewerSet = new Set(viewerProfile.hobbies.map((item) => String(item).toLowerCase()));
    return candidateHobbies.filter((item) => viewerSet.has(String(item).toLowerCase())).length;
  }

  private getMinutesSince(value: string | Date): number | null {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) {
      return null;
    }
    return Math.max(0, Math.floor((Date.now() - date.getTime()) / (1000 * 60)));
  }

  private async buildPendingActions(
    actor: AuthenticatedUser,
    viewerProfile: ViewerProfile | null,
    completeness: CompletenessItem[],
    incomingInterestCount: number,
  ): Promise<PendingActionItem[]> {
    const pending: PendingActionItem[] = [];
    const incomplete = completeness.filter((item) => !item.done);
    if (incomplete.length > 0) {
      pending.push({
        key: 'complete-profile',
        title: 'Complete your profile',
        description: `${incomplete.length} section(s) are still incomplete`,
        ctaLabel: 'Complete now',
        ctaPath: '/profile/me/edit',
        priority: 100,
      });
    }

    const photoCount = viewerProfile?.photos?.length ?? 0;
    if (photoCount < 3) {
      pending.push({
        key: 'upload-photos',
        title: 'Upload more photos',
        description: `Add ${Math.max(1, 3 - photoCount)} more photo(s) to improve trust`,
        ctaLabel: 'Add photos',
        ctaPath: '/profile/me/edit?step=2',
        priority: 90,
      });
    }

    if (incomingInterestCount > 0) {
      pending.push({
        key: 'respond-interests',
        title: 'Respond to pending interests',
        description: `${incomingInterestCount} request(s) are waiting for your response`,
        ctaLabel: 'Review now',
        ctaPath: '/home',
        priority: 85,
      });
    }

    const user = await this.prisma.user.findUnique({
      where: { id: actor.userId },
      select: { email: true, phoneVerified: true },
    });

    if (!user?.email) {
      pending.push({
        key: 'verify-email',
        title: 'Add your email',
        description: 'Email helps with account recovery and trust',
        ctaLabel: 'Update account',
        ctaPath: '/settings',
        priority: 80,
      });
    } else if (!user?.phoneVerified) {
      pending.push({
        key: 'verify-phone',
        title: 'Verify your phone',
        description: 'Verified profiles typically get better responses',
        ctaLabel: 'Verify now',
        ctaPath: '/settings',
        priority: 75,
      });
    }

    return pending.sort((a, b) => b.priority - a.priority).slice(0, 4);
  }

  private buildStatSignals(input: {
    profileViewsProxy: number;
    profileCount: number;
    sentInterests: number;
    profileScore: number;
    profileAnalytics: ProfileAnalytics;
    matchQuality: MatchQuality;
  }): Record<'profileViews' | 'totalMatches' | 'interestsSent' | 'profileScore', StatSignalItem> {
    const viewLift = input.profileAnalytics.weekOverWeekLift;
    const viewTrend: StatSignalItem = {
      trend: viewLift > 0 ? 'up' : viewLift < 0 ? 'down' : 'flat',
      deltaLabel: `${viewLift >= 0 ? '+' : ''}${viewLift}% this week`,
      insight: `${input.profileAnalytics.weeklyViews} people viewed your profile this week`,
    };

    const totalTrend: StatSignalItem = {
      trend: input.matchQuality.highlyCompatibleMatches > 0 ? 'up' : 'flat',
      deltaLabel: `${input.matchQuality.highlyCompatibleMatches} high-quality`,
      insight: `${input.profileCount} discoverable profiles in your pool`,
    };

    const interestsTrend: StatSignalItem = {
      trend: input.sentInterests > 0 ? 'up' : 'flat',
      deltaLabel: `${input.sentInterests} active`,
      insight: 'Responding faster improves match momentum',
    };

    const percentile = Math.max(12, Math.min(98, input.profileScore + 18));
    const scoreTrend: StatSignalItem = {
      trend: input.profileScore >= 70 ? 'up' : 'flat',
      deltaLabel: `Top ${percentile}%`,
      insight: `Your profile performs better than ${percentile}% profiles`,
    };

    return {
      profileViews: viewTrend,
      totalMatches: totalTrend,
      interestsSent: interestsTrend,
      profileScore: scoreTrend,
    };
  }

  private buildActivities(
    role: Role,
    sentInterests: number,
    viewerProfile: ViewerProfile | null,
    recentInteractions: Array<{
      type: InteractionType;
      updatedAt: Date;
      targetProfile: { candidateFullName: string | null };
    }>,
  ): ActivityItem[] {
    const activities: ActivityItem[] = [];

    for (const interaction of recentInteractions) {
      activities.push({
        text:
          interaction.type === InteractionType.SHORTLIST
            ? `You shortlisted ${interaction.targetProfile.candidateFullName || 'a profile'}`
            : `You liked ${interaction.targetProfile.candidateFullName || 'a profile'}`,
        time: this.relativeTime(interaction.updatedAt),
        dot: interaction.type === InteractionType.SHORTLIST ? '#F59E0B' : '#E84393',
      });
    }

    if (sentInterests > 0) {
      activities.push({
        text:
          role === Role.CREATOR
            ? `${sentInterests} invite(s) are pending acceptance`
            : `${sentInterests} invite(s) awaiting your response`,
        time: 'Recently',
        dot: '#E84393',
      });
    }

    if (viewerProfile?.updatedAt) {
      activities.push({
        text: 'Your profile was updated successfully',
        time: this.relativeTime(viewerProfile.updatedAt),
        dot: '#22C55E',
      });
    }

    if (activities.length === 0) {
      activities.push({
        text: 'Start liking or shortlisting profiles to see your recent activity here',
        time: 'Now',
        dot: '#F59E0B',
      });
    }

    return activities.slice(0, 4);
  }

  private relativeTime(value: Date): string {
    const diffMs = Date.now() - value.getTime();
    const mins = Math.floor(diffMs / (1000 * 60));

    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins} min ago`;

    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} hr ago`;

    const days = Math.floor(hours / 24);
    return days === 1 ? 'Yesterday' : `${days} days ago`;
  }
}
