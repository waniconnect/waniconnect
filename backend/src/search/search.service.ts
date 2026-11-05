import { Injectable } from '@nestjs/common';
import { InteractionType, Prisma } from '../prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '../auth/roles.enum';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { SearchQueryDto } from './dto/search-query.dto';
import {
	BLOOD_GROUP_VALUES,
	DIET_VALUES,
	DRINKING_VALUES,
	EDUCATION_LEVEL_VALUES,
	EMPLOYMENT_STATUS_VALUES,
	EXERCISE_VALUES,
	GOTRA_VALUES,
	KULDEVI_VALUES,
	MARITAL_STATUS_VALUES,
	MANGLIK_VALUES,
	MOTHER_TONGUE_VALUES,
	PRESET_HOBBY_VALUES,
	SEARCH_INCOME_RANGE_VALUES,
	SMOKING_VALUES,
	WORK_TYPE_VALUES,
	parseCsvAllowed,
	normalizeAllowedValue,
} from './search.constants';
import { normalizeCandidateFullName, interestSenderKindFromRole, pickLatestInterestForProfile, type InterestSenderKind } from '../interactions/interaction-identity.util';
import { discoverableProfileWhere } from './discoverability.util';
import { resolveCardPhotoUrl, resolveCardPhotoUrls } from '../common/photo-visibility.util';
import {
	estimateProfileCompletionScore,
	resolveProfileCardVerified,
} from '../profile/profile-verified.util';
import { getBlockedRelationshipProfileIds } from '../common/profile-block.util';

/** Phone OTP + email + selfie approval (badge checklist). */
function countVerificationTasks(
	owner?: { emailVerified?: boolean | null; phoneVerified?: boolean | null } | null,
	profile?: { verificationStatus?: string | null; candidatePhoneVerified?: boolean | null } | null,
): number {
	let n = 0;
	if (owner?.phoneVerified || profile?.candidatePhoneVerified) n += 1;
	if (owner?.emailVerified) n += 1;
	if (String(profile?.verificationStatus || '').toUpperCase() === 'APPROVED') n += 1;
	return n;
}

/**
 * Profile quality for Discover / For You tie-breaks.
 * Completion is primary (0–100), then photos, then verification tasks (0–3).
 */
function profileQualityScore(row: {
	profileCompletionScore?: number | null;
	photoCount?: number | null;
	verificationTaskCount?: number | null;
}): number {
	const completion = Math.max(0, Math.min(100, Number(row.profileCompletionScore) || 0));
	const photos = Math.max(0, Number(row.photoCount) || 0);
	const tasks = Math.max(0, Math.min(3, Number(row.verificationTaskCount) || 0));
	// Weights keep completion dominant: 100% beats any photo/task gap.
	return completion * 10_000 + photos * 100 + tasks;
}

const EDUCATION_RANK: Record<string, number> = {
	'10th (ssc)': 1,
	'12th (hsc)': 2,
	diploma: 3,
	"bachelor's (pursuing)": 4,
	"bachelor's (completed)": 5,
	'professional (ca / cs / mbbs / llb / b.ed)': 6,
	"master's (pursuing)": 6,
	"master's (completed)": 7,
	'phd (pursuing)': 8,
	'phd (completed)': 9,
};

/** Profile height dropdown values (must stay aligned with frontend HEIGHTS). */
const PROFILE_HEIGHT_VALUES = [
	"4'6\"",
	"4'8\"",
	"4'10\"",
	"5'0\"",
	"5'1\"",
	"5'2\"",
	"5'3\"",
	"5'4\"",
	"5'5\"",
	"5'6\"",
	"5'7\"",
	"5'8\"",
	"5'9\"",
	"5'10\"",
	"5'11\"",
	"6'0\"",
	"6'1\"",
	"6'2\"",
	"6'3\"",
	"6'4\"",
	"6'5\"",
];

function getOppositeGender(gender?: string | null): string | null {
	if (!gender) {
		return null;
	}

	const normalized = gender.trim().toLowerCase();
	if (normalized === 'male') {
		return 'Female';
	}
	if (normalized === 'female') {
		return 'Male';
	}

	return null;
}

@Injectable()
export class SearchService {
	constructor(private readonly prisma: PrismaService) {}

	async search(actor: AuthenticatedUser, query: SearchQueryDto) {
		const page = query.page ?? 1;
		const limit = query.limit ?? 50;
		const skip = (page - 1) * limit;
		const forYou = query.mode === 'forYou';

		const viewerProfile = await this.findViewerProfile(actor);
		const viewerProfileId = viewerProfile?.id ?? null;
		const blockedProfileIds = await this.getBlockedProfileIds(actor.userId);

		// forYou without partner prefs still ranks opposite-gender profiles
		// (Home / Matches). Pref chips only tighten the pool.
		const effectiveQuery = forYou
			? this.buildForYouSearchQuery(viewerProfile, query)
			: query;

		const where = this.buildWhere(
			effectiveQuery,
			viewerProfileId,
			viewerProfile?.candidateGender,
			blockedProfileIds,
		);

		// Cover page offset in the DB fetch; remaining post-filters are income + partner-fit.
		// Quality sort is in-memory — window must cover deep "Show more" pages.
		const fetchCap = Math.min(Math.max(skip + limit * 6, 120), 2000);
		const needsIncomePostFilter = Boolean(
			normalizeAllowedValue(effectiveQuery.income, SEARCH_INCOME_RANGE_VALUES) &&
				normalizeAllowedValue(effectiveQuery.income, SEARCH_INCOME_RANGE_VALUES) !==
					'No preference',
		);

		const [totalSql, rows] = await Promise.all([
			this.prisma.profile.count({ where }),
			this.prisma.profile.findMany({
				where,
				take: fetchCap,
				orderBy: { createdAt: 'desc' },
				include: {
					photos: { orderBy: { sortOrder: 'asc' }, take: 12 },
					educations: { orderBy: { sortOrder: 'asc' }, take: 3 },
					employments: { orderBy: { sortOrder: 'asc' }, take: 2 },
					businesses: { orderBy: { sortOrder: 'asc' }, take: 2 },
					incomeSources: { select: { id: true }, take: 1 },
					siblings: { select: { id: true }, take: 1 },
					relatives: { select: { id: true }, take: 1 },
					addresses: { select: { id: true }, take: 1 },
					_count: { select: { photos: true } },
					candidateUser: {
						select: {
							lastSeenAt: true,
							phoneVerified: true,
							emailVerified: true,
							settings: { select: { photoVisibility: true, showOnlineStatus: true, readReceipts: true } },
							referredByManager: { select: { groupName: true, slug: true } },
						},
					},
					createdByUser: {
						select: {
							lastSeenAt: true,
							phoneVerified: true,
							emailVerified: true,
							settings: { select: { photoVisibility: true, showOnlineStatus: true, readReceipts: true } },
							referredByManager: { select: { groupName: true, slug: true } },
						},
					},
				},
			}),
		]);

		const postFiltered = rows.filter((p) => {
			if (!this.passPostFilters(p, effectiveQuery)) return false;
			if (forYou && !this.passPartnerFitPrefs(p, viewerProfile)) return false;
			return true;
		});
		const deduped = await this.filterShadowedCreatorProfiles(postFiltered);
		const interactionState = await this.getInteractionState(
			actor.userId,
			viewerProfileId,
			deduped.map((profile) => ({
				id: profile.id,
				candidateUserId: profile.candidateUserId || null,
				createdByUserId: profile.createdByUserId || null,
			})),
		);
		const mutualAcceptedIds = await this.getMutualInterestAcceptedProfileIds(
			actor.userId,
			viewerProfileId,
			deduped,
		);

		// Return both visible and hidden profiles; frontend tabs decide which set to display.
		// Exclude mutual/accepted chat-ready matches (they appear under Accepted Requests).
		const mapped = deduped
			.filter((p) => !mutualAcceptedIds.has(p.id))
			.map((p) => {
			const state = interactionState.get(p.id) || {
				liked: false,
				shortlisted: false,
				skipped: false,
				interestSent: false,
				interestReceived: false,
				interestReceivedFrom: null,
				denied: false,
			};
			const ownerUser =
				p.candidateUserId && p.candidateUser ? p.candidateUser : p.createdByUser;
			const photoVisibility = ownerUser?.settings?.photoVisibility || 'CANDIDATES';
			const photos = resolveCardPhotoUrls(p.photos, photoVisibility, actor.role, false);
			const photo = photos[0] || resolveCardPhotoUrl(p.photos, photoVisibility, actor.role, false);
			const lastSeenAt = ownerUser?.lastSeenAt || null;
			const showLastSeen = ownerUser?.settings?.showOnlineStatus ?? false;
			const verified = resolveProfileCardVerified(p, ownerUser);
			const profileCompletionScore = estimateProfileCompletionScore(p);
			const photoCount = Math.max(
				Number(p._count?.photos) || 0,
				p.photos.filter((x) => x.url?.trim()).length,
				photos.length,
			);
			const verificationTaskCount = countVerificationTasks(ownerUser, p);
			return {
				id: p.id,
				candidateUserId: p.candidateUserId || null,
				createdByUserId: p.createdByUserId || null,
				name: p.candidateFullName,
				createdAt: p.createdAt,
				age: this.calcAge(p.candidateDateOfBirth),
				location: this.formatLocation(
					p.currentCity,
					p.currentCityOther,
					p.currentState,
					p.currentStateOther,
					p.currentCountry,
					p.currentCountryOther,
					p.nativePlace,
				),
				education: p.educations[0]?.degreeType || p.educations[0]?.level || '',
				collegeName: p.educations[0]?.collegeName || p.educations[0]?.universityName || '',
				occupation:
					p.occupation ||
					p.employments[0]?.designation ||
					p.employmentStatus ||
					'',
				companyName:
					p.employments[0]?.companyName ||
					p.businesses[0]?.businessName ||
					'',
				photo,
				photos,
				photoCount,
				profileCompletionScore,
				verificationTaskCount,
				height: p.height || '',
				gotra: p.gotra || '',
				kuldevi: p.kuldevi || '',
				motherTongue: p.motherTongueOther || p.motherTongue || '',
				bloodGroup: p.bloodGroup || '',
				maritalStatus: p.maritalStatus || '',
				diet: p.diet || '',
				manglik: p.manglik || '',
				familyType: p.familyType || '',
				income: p.annualIncome || '',
				employmentStatus: p.employmentStatus || '',
				exercise: p.exercise || '',
				smoking: p.smoking || '',
				drinking: p.drinking || '',
				hobbies: p.hobbies || [],
				verified,
				profileFor: p.profileFor || 'SELF',
				creatorRelation: p.creatorRelation || '',
				profileForOther: p.profileForOther || '',
				managedByCommunity:
					(ownerUser as any)?.referredByManager?.groupName || null,
				liked: state.liked,
				shortlisted: state.shortlisted,
				skipped: state.skipped,
				interestSent: state.interestSent,
				interestReceived: state.interestReceived,
				interestReceivedFrom: state.interestReceivedFrom,
				denied: state.denied,
				photoVisibility,
							lastSeenAt: showLastSeen ? lastSeenAt : null,
							showLastSeen,
			};
		});

		if (forYou) {
			mapped.sort((a, b) => this.sortForYouRows(a, b));
		} else {
			mapped.sort((a, b) => this.sortDiscoverQualityRows(a, b));
		}

		// When the DB window is exhausted, total is the post-sorted mapped size so FE
		// hasMore stops instead of requesting empty deep pages against totalSql.
		const dbWindowExhausted = rows.length < fetchCap;
		const total =
			!needsIncomePostFilter && !forYou
				? (dbWindowExhausted ? mapped.length : Math.max(totalSql, mapped.length))
				: mapped.length;
		const paged = mapped.slice(skip, skip + limit);
		const hasMore = paged.length === limit && skip + limit < total;

		return {
			items: paged,
			total,
			page,
			limit,
			hasMore,
			mode: forYou ? 'forYou' : 'discover',
		};
	}

	/**
	 * Mutual interest = both sides have INTEREST (Accepted Requests / chat unlocked).
	 * These should not reappear in search suggestions.
	 */
	private async getMutualInterestAcceptedProfileIds(
		actorUserId: string,
		viewerProfileId: string | null,
		profiles: Array<{
			id: string;
			candidateUserId: string | null;
			createdByUserId?: string | null;
		}>,
	): Promise<Set<string>> {
		const accepted = new Set<string>();
		if (!viewerProfileId || profiles.length === 0) {
			return accepted;
		}

		const outgoing = await this.prisma.profileInteraction.findMany({
			where: {
				actorUserId,
				type: InteractionType.INTEREST,
				targetProfileId: { in: profiles.map((p) => p.id) },
			},
			select: { targetProfileId: true },
		});
		if (outgoing.length === 0) {
			return accepted;
		}

		const outgoingIds = new Set(outgoing.map((row) => row.targetProfileId));
		const relatedUserIds = [
			...new Set(
				profiles
					.filter((p) => outgoingIds.has(p.id))
					.flatMap((p) =>
						[p.candidateUserId, p.createdByUserId].filter(
							(id): id is string => Boolean(id),
						),
					),
			),
		];

		if (relatedUserIds.length === 0) {
			return accepted;
		}

		const incoming = await this.prisma.profileInteraction.findMany({
			where: {
				targetProfileId: viewerProfileId,
				type: InteractionType.INTEREST,
				actorUserId: { in: relatedUserIds },
			},
			select: { actorUserId: true },
		});
		const incomingUserIds = new Set(incoming.map((row) => row.actorUserId));

		for (const profile of profiles) {
			const related = [profile.candidateUserId, profile.createdByUserId].filter(
				(id): id is string => Boolean(id),
			);
			if (
				outgoingIds.has(profile.id) &&
				related.some((id) => incomingUserIds.has(id))
			) {
				accepted.add(profile.id);
			}
		}

		return accepted;
	}

	private async getInteractionState(
		actorUserId: string,
		viewerProfileId: string | null,
		profiles: Array<{
			id: string;
			candidateUserId: string | null;
			createdByUserId: string | null;
		}>,
	) {
		const DENY = 'DENY' as InteractionType;
		const state = new Map<
			string,
			{
				liked: boolean;
				shortlisted: boolean;
				skipped: boolean;
				interestSent: boolean;
				interestReceived: boolean;
				interestReceivedFrom: InterestSenderKind | null;
				denied: boolean;
			}
		>();

		const profileIds = profiles.map((p) => p.id);
		if (profileIds.length === 0) {
			return state;
		}

		const empty = () => ({
			liked: false,
			shortlisted: false,
			skipped: false,
			interestSent: false,
			interestReceived: false,
			interestReceivedFrom: null as InterestSenderKind | null,
			denied: false,
		});

		for (const profile of profiles) {
			state.set(profile.id, empty());
		}

		const interactions = await this.prisma.profileInteraction.findMany({
			where: {
				actorUserId,
				targetProfileId: { in: profileIds },
				type: {
					in: [
						InteractionType.LIKE,
						InteractionType.SHORTLIST,
						InteractionType.SKIP,
						InteractionType.INTEREST,
						DENY,
					],
				},
			},
			select: {
				targetProfileId: true,
				type: true,
			},
		});

		for (const interaction of interactions) {
			const current = state.get(interaction.targetProfileId) || empty();

			if (interaction.type === InteractionType.LIKE) {
				current.liked = true;
			}
			if (interaction.type === InteractionType.SHORTLIST) {
				current.shortlisted = true;
			}
			if (interaction.type === InteractionType.SKIP) {
				current.skipped = true;
			}
			if (interaction.type === InteractionType.INTEREST) {
				current.interestSent = true;
			}
			if (interaction.type === DENY) {
				current.denied = true;
			}

			state.set(interaction.targetProfileId, current);
		}

		// Incoming interest: other person already sent INTEREST to the viewer's profile.
		if (viewerProfileId) {
			const otherUserIds = [
				...new Set(
					profiles.flatMap((p) =>
						[p.candidateUserId, p.createdByUserId].filter(
							(id): id is string => Boolean(id),
						),
					),
				),
			];

			if (otherUserIds.length > 0) {
				const incoming = await this.prisma.profileInteraction.findMany({
					where: {
						targetProfileId: viewerProfileId,
						type: InteractionType.INTEREST,
						actorUserId: { in: otherUserIds },
					},
					select: {
						actorUserId: true,
						updatedAt: true,
						actorUser: { select: { role: true } },
					},
				});

				for (const profile of profiles) {
					const latest = pickLatestInterestForProfile(incoming, profile);
					const current = state.get(profile.id) || empty();
					current.interestReceived = Boolean(latest && !current.skipped);
					current.interestReceivedFrom = current.interestReceived
						? interestSenderKindFromRole(latest?.actorUser?.role)
						: null;
					// A pending incoming interest reopens the request over a prior deny.
					if (current.interestReceived) {
						current.denied = false;
					}
					state.set(profile.id, current);
				}
			}
		}

		return state;
	}

	async getMatches(actor: AuthenticatedUser, query: SearchQueryDto) {
		return this.search(actor, {
			...query,
			mode: query.mode ?? 'forYou',
			sort: query.sort ?? 'age_asc',
			limit: query.limit ?? 20,
		});
	}

	/** Partner-pref recommendation query — ignores Discover session filter chips. */
	private buildForYouSearchQuery(
		viewer: {
			prefAgeMin?: number | null;
			prefAgeMax?: number | null;
			prefHeightMin?: string | null;
			prefHeightMax?: string | null;
			prefMaritalStatuses?: string[];
			prefEducationLevels?: string[];
			prefLocations?: string[];
		} | null,
		query: SearchQueryDto,
	): SearchQueryDto {
		const marital = Array.isArray(viewer?.prefMaritalStatuses)
			? viewer.prefMaritalStatuses.filter(Boolean)
			: [];
		const education = Array.isArray(viewer?.prefEducationLevels)
			? viewer.prefEducationLevels.filter(Boolean)
			: [];
		const locations = Array.isArray(viewer?.prefLocations)
			? viewer.prefLocations.filter(Boolean)
			: [];
		const heightMin = this.heightToCm(viewer?.prefHeightMin ?? null);
		const heightMax = this.heightToCm(viewer?.prefHeightMax ?? null);

		return {
			page: query.page,
			limit: query.limit ?? 100,
			sort: 'age_asc',
			mode: 'forYou',
			ageMin: viewer?.prefAgeMin ?? undefined,
			ageMax: viewer?.prefAgeMax ?? undefined,
			heightMin: heightMin ?? undefined,
			heightMax: heightMax ?? undefined,
			marital: marital.length ? marital.join(',') : undefined,
			education: education.length ? education.join(',') : undefined,
			locations: locations.length ? locations.join(',') : undefined,
		};
	}

	private hasPartnerFitCriteria(viewer: {
		prefAgeMin?: number | null;
		prefAgeMax?: number | null;
		prefHeightMin?: string | null;
		prefHeightMax?: string | null;
		prefIncomeMinLpa?: number | null;
		prefMaritalStatuses?: string[];
		prefEducationLevels?: string[];
		prefLocations?: string[];
	} | null): boolean {
		if (!viewer) return false;
		if (viewer.prefAgeMin != null || viewer.prefAgeMax != null) return true;
		if (viewer.prefHeightMin || viewer.prefHeightMax) return true;
		if (viewer.prefIncomeMinLpa != null) return true;
		if (Array.isArray(viewer.prefMaritalStatuses) && viewer.prefMaritalStatuses.length) return true;
		if (Array.isArray(viewer.prefEducationLevels) && viewer.prefEducationLevels.length) return true;
		if (Array.isArray(viewer.prefLocations) && viewer.prefLocations.length) return true;
		return false;
	}

	private passPartnerFitPrefs(
		profile: {
			candidateDateOfBirth: Date | null;
			height: string | null;
			annualIncome: string | null;
			maritalStatus: string | null;
			currentCity?: string | null;
			currentCityOther?: string | null;
			currentState?: string | null;
			currentStateOther?: string | null;
			workCity?: string | null;
			workCityOther?: string | null;
			workState?: string | null;
			workStateOther?: string | null;
			nativePlace?: string | null;
			educations?: Array<{ level?: string | null; degreeType?: string | null }>;
		},
		viewer: {
			prefAgeMin?: number | null;
			prefAgeMax?: number | null;
			prefHeightMin?: string | null;
			prefHeightMax?: string | null;
			prefIncomeMinLpa?: number | null;
			prefMaritalStatuses?: string[];
			prefEducationLevels?: string[];
			prefLocations?: string[];
		} | null,
	): boolean {
		if (!this.hasPartnerFitCriteria(viewer)) return true;

		const age = this.calcAge(profile.candidateDateOfBirth);
		if (viewer!.prefAgeMin != null || viewer!.prefAgeMax != null) {
			if (age == null) return false;
			if (viewer!.prefAgeMin != null && age < viewer!.prefAgeMin) return false;
			if (viewer!.prefAgeMax != null && age > viewer!.prefAgeMax) return false;
		}

		if (viewer!.prefHeightMin || viewer!.prefHeightMax) {
			const h = this.heightToCm(profile.height);
			const min = this.heightToCm(viewer!.prefHeightMin ?? null);
			const max = this.heightToCm(viewer!.prefHeightMax ?? null);
			if (h == null) return false;
			if (min != null && h < min) return false;
			if (max != null && h > max) return false;
		}

		if (viewer!.prefIncomeMinLpa != null) {
			const lpa = this.incomeToLpa(profile.annualIncome);
			if (lpa == null || lpa < Number(viewer!.prefIncomeMinLpa)) return false;
		}

		if (Array.isArray(viewer!.prefMaritalStatuses) && viewer!.prefMaritalStatuses.length) {
			const allowed = new Set(viewer!.prefMaritalStatuses.map((s) => s.trim().toLowerCase()));
			const actual = String(profile.maritalStatus || '').trim().toLowerCase();
			if (!actual || !allowed.has(actual)) return false;
		}

		if (Array.isArray(viewer!.prefEducationLevels) && viewer!.prefEducationLevels.length) {
			const eduRank = this.highestEducationRank(profile.educations || []);
			const preferredRanks = viewer!.prefEducationLevels
				.map((l) => EDUCATION_RANK[l.trim().toLowerCase()])
				.filter((r): r is number => r != null);
			const exact = new Set(viewer!.prefEducationLevels.map((l) => l.trim().toLowerCase()));
			const labels = (profile.educations || [])
				.map((e) => String(e.level || e.degreeType || '').trim().toLowerCase())
				.filter(Boolean);
			const hasExact = labels.some((l) => exact.has(l));
			const minPref = preferredRanks.length ? Math.min(...preferredRanks) : null;
			const ok = hasExact || (minPref != null && eduRank != null && eduRank >= minPref);
			if (!ok) return false;
		}

		if (Array.isArray(viewer!.prefLocations) && viewer!.prefLocations.length) {
			const haystack = [
				profile.currentCity,
				profile.currentCityOther,
				profile.currentState,
				profile.currentStateOther,
				profile.workCity,
				profile.workCityOther,
				profile.workState,
				profile.workStateOther,
				profile.nativePlace,
			]
				.map((v) => String(v || '').trim().toLowerCase())
				.filter(Boolean)
				.join(' | ');
			if (!haystack) return false;
			const ok = viewer!.prefLocations.some((loc) => {
				const needle = String(loc || '').trim().toLowerCase();
				return needle && haystack.includes(needle);
			});
			if (!ok) return false;
		}

		return true;
	}

	private sortForYouRows(
		a: {
			verified?: boolean;
			interestReceived?: boolean;
			interestSent?: boolean;
			shortlisted?: boolean;
			lastSeenAt?: Date | string | null;
			profileCompletionScore?: number | null;
			photoCount?: number | null;
			verificationTaskCount?: number | null;
			name: string;
		},
		b: {
			verified?: boolean;
			interestReceived?: boolean;
			interestSent?: boolean;
			shortlisted?: boolean;
			lastSeenAt?: Date | string | null;
			profileCompletionScore?: number | null;
			photoCount?: number | null;
			verificationTaskCount?: number | null;
			name: string;
		},
	): number {
		// Partner-fit already filtered the pool. Keep engagement prefs first,
		// then profile quality (completion → photos → verification tasks).
		const engagementDiff = this.scoreForYou(b) - this.scoreForYou(a);
		if (engagementDiff !== 0) return engagementDiff;
		const qualityDiff = profileQualityScore(b) - profileQualityScore(a);
		if (qualityDiff !== 0) return qualityDiff;
		return String(a.name || '').localeCompare(String(b.name || ''));
	}

	/** Discover: completion first, then photos, then verification tasks. */
	private sortDiscoverQualityRows(
		a: {
			profileCompletionScore?: number | null;
			photoCount?: number | null;
			verificationTaskCount?: number | null;
			name: string;
		},
		b: {
			profileCompletionScore?: number | null;
			photoCount?: number | null;
			verificationTaskCount?: number | null;
			name: string;
		},
	): number {
		const qualityDiff = profileQualityScore(b) - profileQualityScore(a);
		if (qualityDiff !== 0) return qualityDiff;
		return String(a.name || '').localeCompare(String(b.name || ''));
	}

	private scoreForYou(row: {
		verified?: boolean;
		interestReceived?: boolean;
		interestSent?: boolean;
		shortlisted?: boolean;
		lastSeenAt?: Date | string | null;
	}): number {
		let score = 0;
		if (row.verified) score += 45;
		if (row.interestReceived && !row.interestSent) score += 90;
		if (!row.interestSent) score += 18;
		if (row.shortlisted) score += 8;
		if (row.lastSeenAt) {
			const days = (Date.now() - new Date(row.lastSeenAt).getTime()) / (1000 * 60 * 60 * 24);
			if (days < 1) score += 22;
			else if (days < 7) score += 12;
			else if (days < 21) score += 5;
		}
		return score;
	}

	private incomeToLpa(rawIncome: string | null | undefined): number | null {
		const raw = String(rawIncome ?? '').trim();
		if (!raw) return null;
		const lower = raw.toLowerCase().replace(/,/g, '');
		const numeric = Number(lower.match(/-?\d+(?:\.\d+)?/)?.[0]);
		if (!Number.isFinite(numeric)) return null;
		const markedAsLpa = /\blpa\b|\blakh\b|\blac\b|\blacs\b|\blakhs\b/i.test(lower);
		const absoluteRupees = !markedAsLpa && Math.abs(numeric) >= 1000;
		return absoluteRupees ? numeric / 100_000 : numeric;
	}

	private highestEducationRank(
		educations: Array<{ level?: string | null; degreeType?: string | null }>,
	): number | null {
		let best: number | null = null;
		for (const edu of educations) {
			const level = String(edu?.level || edu?.degreeType || '').trim().toLowerCase();
			const rank = EDUCATION_RANK[level];
			if (rank != null && (best == null || rank > best)) best = rank;
		}
		return best;
	}

	private async findViewerProfile(actor: AuthenticatedUser) {
		if (actor.role === Role.CANDIDATE) {
			return this.prisma.profile.findUnique({
				where: { candidateUserId: actor.userId },
				include: { educations: { orderBy: { sortOrder: 'asc' } } },
			});
		}
		if (actor.role === Role.CREATOR) {
			return this.prisma.profile.findFirst({
				where: { createdByUserId: actor.userId },
				orderBy: { createdAt: 'desc' },
				include: { educations: { orderBy: { sortOrder: 'asc' } } },
			});
		}
		return null;
	}

	private buildWhere(
		query: SearchQueryDto,
		viewerProfileId: string | null,
		viewerGender: string | null | undefined,
		blockedProfileIds: string[],
	): Prisma.ProfileWhereInput {
		const where: Prisma.ProfileWhereInput = {
			// Discover includes pending review / document-pending; only rejected stay hidden.
			verificationStatus: { not: 'REJECTED' },
		};
		const andFilters: Prisma.ProfileWhereInput[] = [];

		const oppositeGender = getOppositeGender(viewerGender);
		if (oppositeGender) {
			where.candidateGender = {
				equals: oppositeGender,
				mode: 'insensitive',
			};
		}

		if (viewerProfileId) {
			where.id = { notIn: [viewerProfileId, ...blockedProfileIds] };
		} else if (blockedProfileIds.length > 0) {
			where.id = { notIn: blockedProfileIds };
		}

		// Filter out profiles whose owner is deleted/banned/paused/hidden
		andFilters.push(discoverableProfileWhere());

		const q = query.q?.trim();
		if (q) {
			where.OR = [
				{ candidateFullName: { contains: q, mode: 'insensitive' } },
				{ currentCity: { contains: q, mode: 'insensitive' } },
				{ currentCountry: { contains: q, mode: 'insensitive' } },
				{ workCountry: { contains: q, mode: 'insensitive' } },
				{ nativePlace: { contains: q, mode: 'insensitive' } },
				{ occupation: { contains: q, mode: 'insensitive' } },
				{ motherTongue: { contains: q, mode: 'insensitive' } },
				{ motherTongueOther: { contains: q, mode: 'insensitive' } },
				{ gotra: { contains: q, mode: 'insensitive' } },
				{ maritalStatus: { contains: q, mode: 'insensitive' } },
			];
		}

		const locations = this.parseFreeTextCsv(query.locations);
		if (locations.length > 0) {
			andFilters.push({
				OR: locations.flatMap((loc) => [
					{ currentCity: { contains: loc, mode: 'insensitive' as const } },
					{ currentCityOther: { contains: loc, mode: 'insensitive' as const } },
					{ workCity: { contains: loc, mode: 'insensitive' as const } },
					{ workCityOther: { contains: loc, mode: 'insensitive' as const } },
					{
						employments: {
							some: {
								OR: [
									{ workCity: { contains: loc, mode: 'insensitive' as const } },
									{ workCityOther: { contains: loc, mode: 'insensitive' as const } },
								],
							},
						},
					},
				]),
			});
		}

		const countries = this.parseFreeTextCsv(query.countries);
		if (countries.length > 0) {
			andFilters.push({
				OR: countries.flatMap((country) => [
					{ currentCountry: { equals: country, mode: 'insensitive' as const } },
					{ currentCountryOther: { equals: country, mode: 'insensitive' as const } },
					{ workCountry: { equals: country, mode: 'insensitive' as const } },
					{ workCountryOther: { equals: country, mode: 'insensitive' as const } },
					{
						employments: {
							some: {
								OR: [
									{ workCountry: { equals: country, mode: 'insensitive' as const } },
									{ workCountryOther: { equals: country, mode: 'insensitive' as const } },
								],
							},
						},
					},
				]),
			});
		}

		const marital = parseCsvAllowed(query.marital, MARITAL_STATUS_VALUES);
		if (marital.length > 0) where.maritalStatus = { in: marital };

		const gotra = parseCsvAllowed(query.gotra, GOTRA_VALUES);
		if (gotra.length > 0) where.gotra = { in: gotra };

		const kuldevi = parseCsvAllowed(query.kuldevi, KULDEVI_VALUES);
		if (kuldevi.length > 0) where.kuldevi = { in: kuldevi };

		const motherTongue = parseCsvAllowed(query.motherTongue, MOTHER_TONGUE_VALUES);
		if (motherTongue.length > 0) {
			andFilters.push({
				OR: [
					{ motherTongue: { in: motherTongue } },
					{ motherTongueOther: { in: motherTongue } },
				],
			});
		}

		const manglik = normalizeAllowedValue(query.manglik, MANGLIK_VALUES);
		if (manglik) {
			where.manglik = { equals: manglik, mode: 'insensitive' };
		}

		const bloodGroup = parseCsvAllowed(query.bloodGroup, BLOOD_GROUP_VALUES);
		if (bloodGroup.length > 0) where.bloodGroup = { in: bloodGroup };

		const occupation = this.parseFreeTextCsv(query.occupation);
		if (occupation.length > 0) {
			andFilters.push({
				OR: occupation.map((o) => ({ occupation: { contains: o, mode: 'insensitive' as const } })),
			});
		}

		const empStatus = parseCsvAllowed(query.empStatus, EMPLOYMENT_STATUS_VALUES);
		if (empStatus.length > 0) where.employmentStatus = { in: empStatus };

		const workType = parseCsvAllowed(query.workType, WORK_TYPE_VALUES);
		if (workType.length > 0) where.workType = { in: workType };

		const diet = parseCsvAllowed(query.diet, DIET_VALUES);
		if (diet.length > 0) where.diet = { in: diet };

		const smoking = normalizeAllowedValue(query.smoking, SMOKING_VALUES);
		if (smoking) {
			where.smoking = { equals: smoking, mode: 'insensitive' };
		}

		const drinking = normalizeAllowedValue(query.drinking, DRINKING_VALUES);
		if (drinking) {
			where.drinking = { equals: drinking, mode: 'insensitive' };
		}

		const exercise = normalizeAllowedValue(query.exercise, EXERCISE_VALUES);
		if (exercise) {
			where.exercise = { equals: exercise, mode: 'insensitive' };
		}

		const hobbies = parseCsvAllowed(query.hobbies, PRESET_HOBBY_VALUES);
		if (hobbies.length > 0) where.hobbies = { hasSome: hobbies };

		if (query.ageMin || query.ageMax) {
			const now = new Date();
			const minAge = query.ageMin ?? 18;
			const maxAge = query.ageMax ?? 80;
			const dobGte = new Date(now.getFullYear() - maxAge, now.getMonth(), now.getDate());
			const dobLte = new Date(now.getFullYear() - minAge, now.getMonth(), now.getDate());
			where.candidateDateOfBirth = { gte: dobGte, lte: dobLte };
		}

		if (query.heightMin || query.heightMax) {
			const minCm = query.heightMin ?? 130;
			const maxCm = query.heightMax ?? 220;
			const heightsInRange = PROFILE_HEIGHT_VALUES.filter((h) => {
				const cm = this.heightToCm(h);
				return cm != null && cm >= minCm && cm <= maxCm;
			});
			if (heightsInRange.length > 0) {
				where.height = { in: heightsInRange };
			} else {
				// Impossible range → empty result without a full table scan.
				where.height = { in: ['__no_height_match__'] };
			}
		}

		const education = parseCsvAllowed(query.education, EDUCATION_LEVEL_VALUES);
		if (education.length > 0) {
			where.educations = {
				some: {
					OR: [
						{ level: { in: education } },
						{ degreeType: { in: education } },
					],
				},
			};
		}

		if (andFilters.length > 0) {
			where.AND = andFilters;
		}

		return where;
	}

	/**
	 * When a claimed candidate (candidateUserId set) exists for the same display name,
	 * hide unclaimed creator-managed duplicates from Discover/Home so interest CTAs
	 * stay attached to the account that actually sent/received interest.
	 */
	private async filterShadowedCreatorProfiles<
		T extends {
			id: string;
			candidateFullName: string | null;
			candidateUserId: string | null;
		},
	>(profiles: T[]): Promise<T[]> {
		const unclaimedNames = [
			...new Set(
				profiles
					.filter((p) => !p.candidateUserId)
					.map((p) => normalizeCandidateFullName(p.candidateFullName))
					.filter(Boolean),
			),
		];
		if (unclaimedNames.length === 0) {
			return profiles;
		}

		const claimed = await this.prisma.profile.findMany({
			where: {
				candidateUserId: { not: null },
				verificationStatus: { not: 'REJECTED' },
				OR: unclaimedNames.map((name) => ({
					candidateFullName: { equals: name, mode: 'insensitive' as const },
				})),
			},
			select: { candidateFullName: true },
			take: 200,
		});
		const claimedNames = new Set(
			claimed.map((row) => normalizeCandidateFullName(row.candidateFullName)).filter(Boolean),
		);
		if (claimedNames.size === 0) {
			return profiles;
		}

		return profiles.filter((profile) => {
			if (profile.candidateUserId) return true;
			const name = normalizeCandidateFullName(profile.candidateFullName);
			return !name || !claimedNames.has(name);
		});
	}

	private async getBlockedProfileIds(actorUserId: string): Promise<string[]> {
		return getBlockedRelationshipProfileIds(this.prisma, actorUserId);
	}

	private passPostFilters(profile: {
		height: string | null;
		annualIncome: string | null;
	}, query: SearchQueryDto): boolean {
		// Height is applied in SQL via PROFILE_HEIGHT_VALUES; keep a soft check for
		// legacy free-text heights that are not in the dropdown list.
		if (query.heightMin || query.heightMax) {
			const h = this.heightToCm(profile.height);
			const min = query.heightMin ?? 130;
			const max = query.heightMax ?? 220;
			if (h != null && (h < min || h > max)) return false;
		}

		const incomeBand = normalizeAllowedValue(query.income, SEARCH_INCOME_RANGE_VALUES);
		if (incomeBand && incomeBand !== 'No preference') {
			const incomeNum = this.parseIncomeValue(profile.annualIncome);
			if (!this.incomeInRange(incomeNum, incomeBand)) return false;
		}

		return true;
	}

	private formatLocation(
		city: string | null | undefined,
		cityOther: string | null | undefined,
		state: string | null | undefined,
		stateOther: string | null | undefined,
		country: string | null | undefined,
		countryOther: string | null | undefined,
		nativePlace: string | null | undefined,
	): string {
		const resolve = (value?: string | null, other?: string | null) => {
			if (!value) return '';
			if (value === 'Other') return (other || '').trim();
			return value.trim();
		};
		const parts = [
			resolve(city, cityOther),
			resolve(state, stateOther),
			resolve(country, countryOther),
		].filter(Boolean);
		if (parts.length > 0) return parts.join(', ');
		return nativePlace?.trim() || '';
	}

	private calcAge(dob: Date | null): number | null {
		if (!dob) return null;
		const diff = Date.now() - dob.getTime();
		return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
	}

	private sortRows(
		a: { age: number | null; name: string },
		b: { age: number | null; name: string },
		sort: NonNullable<SearchQueryDto['sort']>,
	): number {
		switch (sort) {
			case 'age_asc':
				return (a.age ?? 999) - (b.age ?? 999);
			case 'age_desc':
				return (b.age ?? 0) - (a.age ?? 0);
			case 'name_asc':
				return a.name.localeCompare(b.name);
			case 'name_desc':
				return b.name.localeCompare(a.name);
			default:
				return 0;
		}
	}

	private heightToCm(height: string | null): number | null {
		if (!height) return null;

		const digitOnly = height.match(/^\d{3}$/);
		if (digitOnly) return Number(height);

		const feetInch = height.match(/(\d+)\s*'?\s*(\d+)?\s*"?/);
		if (!feetInch) return null;

		const feet = Number(feetInch[1]);
		const inches = Number(feetInch[2] || 0);
		if (Number.isNaN(feet) || Number.isNaN(inches)) return null;

		return Math.round((feet * 12 + inches) * 2.54);
	}

	private parseFreeTextCsv(value?: string): string[] {
		if (!value) {
			return [];
		}

		return value
			.split(',')
			.map((part) => part.trim())
			.filter(Boolean);
	}

	private parseIncomeValue(value: string | null): number | null {
		if (!value) return null;
		const normalized = value.toUpperCase().replace(/,/g, '');

		const lpa = normalized.match(/(\d+(?:\.\d+)?)\s*L/);
		if (lpa) return Math.round(Number(lpa[1]) * 100000);

		const plain = normalized.match(/(\d+(?:\.\d+)?)/);
		if (plain) return Math.round(Number(plain[1]));

		return null;
	}

	private incomeInRange(income: number | null, band: (typeof SEARCH_INCOME_RANGE_VALUES)[number]): boolean {
		if (income == null) return false;

		switch (band) {
			case 'Below Rs5L':
				return income < 500000;
			case 'Rs5L-Rs10L':
				return income >= 500000 && income <= 1000000;
			case 'Rs10L-Rs20L':
				return income > 1000000 && income <= 2000000;
			case 'Rs20L-Rs50L':
				return income > 2000000 && income <= 5000000;
			case 'Rs50L+':
				return income > 5000000;
			default:
				return true;
		}
	}
}
