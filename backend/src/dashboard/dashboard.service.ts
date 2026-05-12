import { Injectable } from '@nestjs/common';
import { InteractionType, InviteStatus, Prisma } from '@prisma/client';
import { Role } from '../auth/roles.enum';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { PrismaService } from '../prisma/prisma.service';
import { SearchService } from '../search/search.service';

const DENY_INTERACTION = 'DENY' as unknown as InteractionType;

type MatchItem = {
  id: string;
  name: string;
  age: number | null;
  location: string;
  occupation: string;
  compatibility: number;
  photo: string;
  liked: boolean;
  lastSeenAt: string | null;
  showLastSeen: boolean;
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
  name: string;
  age: number | null;
  location: string;
  occupation: string;
  photo: string;
  receivedAt: string;
  photoVisibility: string;
  lastSeenAt: string | null;
  showLastSeen: boolean;
};

type AcceptedRequestItem = {
  profileId: string;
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
    ] = await Promise.all([
      this.searchService.getMatches(actor, { limit: 6 }),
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
          ],
        },
      }),
      this.getProfileViewsProxy(actor, viewerProfileId),
      this.getSentInterestsCount(actor, viewerProfileId),
      this.getRecentInteractions(actor.userId),
      this.getIncomingInterestRequests(actor, viewerProfile, blockedProfileIds),
      this.getAcceptedInterestRequests(actor, viewerProfile, blockedProfileIds),
    ]);

    const recentMatches = (matchesResult.items || [])
      .filter((m) => !blockedProfileIds.includes(m.id) && !m.skipped)
      .slice(0, 3)
      .map((m) => ({
      id: m.id,
      name: m.name,
      age: m.age,
      location: m.location,
      occupation: m.occupation,
      compatibility: m.compatibility,
      photo: m.photo,
      liked: Boolean(m.liked),
      lastSeenAt: m.lastSeenAt || null,
      showLastSeen: Boolean(m.showLastSeen),
      } as MatchItem));

    const profileScore = this.computeProfileScore(viewerProfile);
    const completeness = this.computeCompleteness(viewerProfile);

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
      interestRequests,
      acceptedRequests,
      activities: this.buildActivities(actor.role, sentInterests, viewerProfile, recentInteractions),
      completeness,
    };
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
        candidateUserId: { in: requesterUserIds },
        id: blockedProfileIds.length ? { notIn: blockedProfileIds } : undefined,
        AND: [
          {
            OR: [
              { candidateUser: { isNot: { settings: { is: { profileVisible: false } } } } },
              { candidateUser: { is: null } },
            ],
          },
        ],
      },
      select: {
        id: true,
        candidateUserId: true,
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
        candidateUser: {
          select: { lastSeenAt: true, settings: { select: { photoVisibility: true, showLastSeen: true, readReceipts: true } } },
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
        if (!profile.candidateUserId) {
          return null;
        }

        const acceptedAt = latestIncomingByUserId.get(profile.candidateUserId);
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

        return {
          profileId: profile.id,
          name: profile.candidateFullName || 'Candidate',
          age: profile.candidateDateOfBirth
            ? Math.floor((Date.now() - profile.candidateDateOfBirth.getTime()) / (1000 * 60 * 60 * 24 * 365.25))
            : null,
          location: profile.currentCity || profile.nativePlace || 'Location not set',
          occupation: profile.occupation || 'Not specified',
          photo: profile.photos[0]?.url || '',
          acceptedAt: acceptedAt.toISOString(),
          liked: interactionTypes.has(InteractionType.LIKE),
          shortlisted: interactionTypes.has(InteractionType.SHORTLIST),
          photoVisibility: profile.candidateUser?.settings?.photoVisibility || 'MATCHES',
          lastSeenAt: profile.candidateUser?.settings?.showLastSeen
            ? this.toIsoString(profile.candidateUser?.lastSeenAt)
            : null,
          showLastSeen: profile.candidateUser?.settings?.showLastSeen ?? false,
        } as AcceptedRequestItem;
      })
      .filter((item): item is AcceptedRequestItem => Boolean(item))
      .sort((a, b) => Date.parse(b.acceptedAt) - Date.parse(a.acceptedAt))
      .slice(0, 8);
  }

  private async getIncomingInterestRequests(
    actor: AuthenticatedUser,
    viewerProfile: ViewerProfile | null,
    blockedProfileIds: string[],
  ): Promise<InterestRequestItem[]> {
    if (actor.role !== Role.CANDIDATE || !viewerProfile) {
      return [];
    }

    const incoming = await this.prisma.profileInteraction.findMany({
      where: {
        targetProfileId: viewerProfile.id,
        type: InteractionType.INTEREST,
      },
      orderBy: { updatedAt: 'desc' },
      take: 8,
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
        candidateUserId: { in: requesterUserIds },
        id: blockedProfileIds.length ? { notIn: blockedProfileIds } : undefined,
        AND: [
          {
            OR: [
              { candidateUser: { isNot: { settings: { is: { profileVisible: false } } } } },
              { candidateUser: { is: null } },
            ],
          },
        ],
      },
      select: {
        id: true,
        candidateUserId: true,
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
        candidateUser: {
          select: { lastSeenAt: true, settings: { select: { photoVisibility: true, showLastSeen: true, readReceipts: true } } },
        },
      },
    });

    const profileByUserId = new Map(
      requesterProfiles
        .filter((profile) => profile.candidateUserId)
        .map((profile) => [profile.candidateUserId as string, profile]),
    );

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

    return incoming
      .map((item) => {
        const requesterProfile = profileByUserId.get(item.actorUserId);
        if (!requesterProfile) {
          return null;
        }

        const viewerResponseTypes = responseTypesByProfileId.get(requesterProfile.id) ?? new Set<InteractionType>();
        if (
          viewerResponseTypes.has(InteractionType.INTEREST) ||
          viewerResponseTypes.has(InteractionType.SKIP) ||
          viewerResponseTypes.has(DENY_INTERACTION)
        ) {
          return null;
        }

        return {
          profileId: requesterProfile.id,
          name: requesterProfile.candidateFullName || 'Candidate',
          age: requesterProfile.candidateDateOfBirth
            ? Math.floor((Date.now() - requesterProfile.candidateDateOfBirth.getTime()) / (1000 * 60 * 60 * 24 * 365.25))
            : null,
          location: requesterProfile.currentCity || requesterProfile.nativePlace || 'Location not set',
          occupation: requesterProfile.occupation || 'Not specified',
          photo: requesterProfile.photos[0]?.url || '',
          receivedAt: item.updatedAt.toISOString(),
          photoVisibility: requesterProfile.candidateUser?.settings?.photoVisibility || 'MATCHES',
          lastSeenAt: requesterProfile.candidateUser?.settings?.showLastSeen
            ? this.toIsoString(requesterProfile.candidateUser?.lastSeenAt)
            : null,
          showLastSeen: requesterProfile.candidateUser?.settings?.showLastSeen ?? false,
        } as InterestRequestItem;
      })
      .filter((item): item is InterestRequestItem => Boolean(item));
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
