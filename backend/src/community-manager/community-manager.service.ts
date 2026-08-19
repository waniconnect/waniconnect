import {
	BadRequestException,
	ForbiddenException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
	ProfileFor,
	RelativeCategory,
	Role,
	SiblingType,
	User,
	CrmReferralStatus,
	NotificationType,
	ReferralAttributionSource,
	ReferralAttributionEventType,
} from '../prisma/client';
import { Role as AuthRole } from '../auth/roles.enum';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ReferralAttributionService } from '../referral/referral-attribution.service';
import { getCommunityCrmFlags } from './community-crm-flags';
import { resolvePersonNameParts } from '../common/person-name.util';
import { ReferralSignupDto } from './dto/referral-signup.dto';
import { ReferralListQueryDto } from './dto/referral-list-query.dto';
import { CreateManagerNoteDto } from './dto/create-manager-note.dto';
import { UpdateCrmStatusDto } from './dto/update-crm-status.dto';
import { BulkCrmStatusDto, EscalateReferralDto } from './dto/community-actions.dto';
import { CreateManualReferralDto } from './dto/create-manual-referral.dto';
import { AuthService } from '../auth/auth.service';
import { AuthSessionService, type SessionRequestMeta } from '../auth/auth-session.service';
import { sessionMetaFromRequest } from '../auth/session-meta';
import { ShareProfileService } from '../share-profile/ShareProfile.service';
import {
	buildWaniConnectStatus,
	computeMatchCompatibility,
	computePartnerLifecycle,
	educationSummary,
	type PartnerLifecycleStage,
} from './partner-lifecycle.util';
import { UpdateCommunityProfileDto } from './dto/update-community-profile.dto';

const PROFILE_FOR_MAP: Record<string, ProfileFor> = {
	Self: ProfileFor.SELF,
	Son: ProfileFor.SON,
	Daughter: ProfileFor.DAUGHTER,
	Brother: ProfileFor.BROTHER,
	Sister: ProfileFor.SISTER,
	Other: ProfileFor.OTHER,
};

@Injectable()
export class CommunityManagerService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly jwtService: JwtService,
		private readonly notificationsService: NotificationsService,
		private readonly authService: AuthService,
		private readonly authSessions: AuthSessionService,
		private readonly referralAttribution: ReferralAttributionService,
		private readonly shareProfileService: ShareProfileService,
	) {}

	private get profileInclude() {
		return {
			photos: { orderBy: { sortOrder: 'asc' as const } },
			educations: { orderBy: { sortOrder: 'asc' as const } },
			employments: { orderBy: { sortOrder: 'asc' as const } },
			businesses: { orderBy: { sortOrder: 'asc' as const } },
			incomeSources: { orderBy: { sortOrder: 'asc' as const } },
			siblings: { orderBy: { sortOrder: 'asc' as const } },
			relatives: { orderBy: { sortOrder: 'asc' as const } },
			addresses: { orderBy: { sortOrder: 'asc' as const } },
			candidateUser: {
				select: {
					id: true,
					email: true,
					phone: true,
					fullName: true,
					phoneVerified: true,
					lastSeenAt: true,
				},
			},
			createdByUser: {
				select: {
					id: true,
					email: true,
					phone: true,
					fullName: true,
				},
			},
		};
	}

	// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

	/**
	 * Resolve community org for an authenticated CM user.
	 * Owner (CommunityManager.userId) = ADMIN; team members via CommunityOrgMember.
	 */
	private async getCommunityManager(userId: string) {
		const owned = await this.prisma.communityManager.findUnique({
			where: { userId },
			include: { user: { select: { fullName: true, email: true } } },
		});
		if (owned) {
			if (!owned.isActive) {
				throw new ForbiddenException('Community manager account is deactivated');
			}
			return { ...owned, orgRole: 'ADMIN' as const };
		}

		const membership = await this.prisma.communityOrgMember.findFirst({
			where: { userId, isActive: true },
			include: {
				communityManager: {
					include: { user: { select: { fullName: true, email: true } } },
				},
			},
		});
		if (!membership || !membership.communityManager) {
			throw new NotFoundException('Community manager profile not found');
		}
		if (!membership.communityManager.isActive) {
			throw new ForbiddenException('Community manager account is deactivated');
		}
		return {
			...membership.communityManager,
			orgRole: membership.role as 'ADMIN' | 'STAFF',
			membershipId: membership.id,
		};
	}

	private assertOrgAdmin(cm: { orgRole?: string }) {
		if (cm.orgRole !== 'ADMIN') {
			throw new ForbiddenException('Only community org admins can manage the team');
		}
	}

	private async writeAudit(
		cmId: string,
		actorUserId: string,
		action: string,
		entityType?: string,
		entityId?: string,
		meta?: Record<string, unknown>,
	) {
		try {
			await this.prisma.communityCrmAuditLog.create({
				data: {
					communityManagerId: cmId,
					actorUserId,
					action: action as any,
					entityType: entityType || null,
					entityId: entityId || null,
					meta: meta ? (meta as any) : undefined,
				},
			});
		} catch {
			// never block primary action on audit failure
		}
	}

	private formatAttributionHistoryTitle(entry: {
		eventType: string;
		source?: string | null;
	}) {
		if (entry.eventType === 'CRM_MANUAL_ADD') return 'Added manually from CRM';
		if (entry.eventType === 'SIGNUP_ATTRIBUTED') {
			if (entry.source === 'CRM_MANUAL') return 'Added manually from CRM';
			if (entry.source === 'SIGNUP_REF') return 'Signed up via referral link';
			return 'Signup attributed to community';
		}
		if (entry.eventType === 'SLUG_VALIDATED') return 'Referral link opened';
		return String(entry.eventType || 'event').replace(/_/g, ' ').toLowerCase();
	}

	private formatHistoryAuditTitle(action: string) {
		const labels: Record<string, string> = {
			ADD_NOTE: 'Note added',
			UPDATE_CRM_STATUS: 'CRM status updated',
			ASSIGN_REFERRAL: 'Referral assigned',
			REFERRAL_ATTRIBUTED: 'Referral attributed via signup',
			REFERRAL_MANUAL_ADD: 'Added manually from CRM',
			REQUEST_ADOPT: 'Adopt requested',
			CREATE_INTRO: 'Intro created',
			ESCALATE_REFERRAL: 'Referral escalated',
			VIEW_PROFILE: 'Profile viewed',
		};
		return labels[action] || String(action).replace(/_/g, ' ').toLowerCase();
	}

	private async buildReferralHistoryTimeline(
		profileId: string,
		candidateUserId: string,
		notes: Array<{
			id: string;
			body: string;
			createdAt: Date;
			manager?: { groupName?: string | null } | null;
		}>,
		attributionLineage: Array<{
			id: string;
			eventType: string;
			source?: string | null;
			referralSlug?: string | null;
			createdAt: Date;
			communityManager?: { groupName?: string | null } | null;
		}>,
	) {
		const [audits, assignments, adoptRequests] = await Promise.all([
			this.prisma.communityCrmAuditLog.findMany({
				where: {
					OR: [{ entityId: candidateUserId }, { entityId: profileId }],
				},
				orderBy: { createdAt: 'desc' },
				take: 100,
				include: {
					actor: { select: { id: true, fullName: true, email: true } },
					communityManager: { select: { id: true, groupName: true, slug: true } },
				},
			}),
			this.prisma.communityReferralAssignment.findMany({
				where: { referredUserId: candidateUserId },
				include: {
					assignee: { select: { id: true, fullName: true } },
					communityManager: { select: { id: true, groupName: true } },
				},
				orderBy: { updatedAt: 'desc' },
			}),
			this.prisma.communityAdoptRequest.findMany({
				where: { profileId },
				include: {
					requestingManager: { select: { id: true, groupName: true } },
				},
				orderBy: { requestedAt: 'desc' },
			}),
		]);

		const events: Array<{
			id: string;
			kind: string;
			title: string;
			description?: string | null;
			createdAt: Date;
			actorLabel?: string | null;
			meta?: Record<string, unknown> | null;
		}> = [];

		for (const entry of attributionLineage) {
			events.push({
				id: `attr-${entry.id}`,
				kind: 'attribution',
				title: this.formatAttributionHistoryTitle(entry),
				createdAt: entry.createdAt,
				actorLabel: entry.communityManager?.groupName || null,
				meta: {
					source: entry.source,
					eventType: entry.eventType,
					referralSlug: entry.referralSlug,
				},
			});
		}

		for (const audit of audits) {
			events.push({
				id: `audit-${audit.id}`,
				kind: 'audit',
				title: this.formatHistoryAuditTitle(String(audit.action)),
				createdAt: audit.createdAt,
				actorLabel: audit.actor?.fullName || audit.communityManager?.groupName || null,
				meta: (audit.meta as Record<string, unknown>) || null,
			});
		}

		for (const note of notes) {
			events.push({
				id: `note-${note.id}`,
				kind: 'note',
				title: 'Manager note',
				description: note.body,
				createdAt: note.createdAt,
				actorLabel: note.manager?.groupName || null,
			});
		}

		for (const assignment of assignments) {
			events.push({
				id: `assign-${assignment.id}`,
				kind: 'assignment',
				title: 'Referral assigned',
				description: assignment.note,
				createdAt: assignment.updatedAt || assignment.createdAt,
				actorLabel: assignment.communityManager?.groupName || null,
				meta: {
					assignee: assignment.assignee?.fullName,
					dueAt: assignment.dueAt?.toISOString?.() || assignment.dueAt,
				},
			});
		}

		for (const adopt of adoptRequests) {
			events.push({
				id: `adopt-${adopt.id}`,
				kind: 'adopt',
				title: `Adopt request ${String(adopt.status).toLowerCase()}`,
				createdAt: adopt.respondedAt || adopt.requestedAt,
				actorLabel: adopt.requestingManager?.groupName || null,
			});
		}

		events.sort(
			(a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
		);

		return events.slice(0, 80);
	}

	private ageFromDob(dob?: Date | null) {
		if (!dob) return null;
		return Math.floor((Date.now() - new Date(dob).getTime()) / 31557600000);
	}

	private summarizeProfileForMatch(profile: any, user?: any) {
		const edSummary = educationSummary(profile);
		return {
			profileId: profile.id,
			fullName: profile.candidateFullName,
			gender: profile.candidateGender,
			age: this.ageFromDob(profile.candidateDateOfBirth),
			community: profile.community,
			gotra: profile.gotra,
			maritalStatus: profile.maritalStatus,
			motherTongue: profile.motherTongue,
			manglik: profile.manglik,
			height: profile.height,
			diet: profile.diet,
			occupation: profile.occupation,
			educationSummary: edSummary,
			annualIncome: profile.annualIncome,
			currentCity: profile.currentCity,
			currentState: profile.currentState,
			about: profile.about,
			completion: this.calculateProfileCompletion(profile),
			crmStatus: user?.crmStatus || null,
			verificationStatus: profile.verificationStatus ?? null,
			username: profile.username ?? null,
			originManager: user?.referredByManager
				? {
						id: user.referredByManager.id,
						groupName: user.referredByManager.groupName,
						slug: user.referredByManager.slug,
					}
				: null,
			birthPlace: profile.birthPlace,
			birthTime: profile.birthTime,
			rashi: profile.rashi,
			nakshatra: profile.nakshatra,
		};
	}

	private async resolveReferralLifecycleContext(userId: string, profile: any) {
		const user = await this.prisma.user.findUnique({
			where: { id: userId },
			select: {
				id: true,
				crmStatus: true,
				emailVerified: true,
				phoneVerified: true,
				partnerLifecycleStage: true,
				createdAt: true,
				fullName: true,
			},
		});
		if (!user) {
			return {
				lifecycleStage: 'IMPORTED' as PartnerLifecycleStage,
				waniConnectStatus: buildWaniConnectStatus({}),
			};
		}
		const completion = profile
			? this.calculateProfileCompletion(profile)
			: 0;
		const connectedIntro = profile?.id
			? await this.prisma.communityIntro.count({
					where: {
						status: 'CONNECTED',
						OR: [{ profileAId: profile.id }, { profileBId: profile.id }],
					},
				})
			: 0;
		const lifecycleStage = computePartnerLifecycle({
			partnerLifecycleStage: user.partnerLifecycleStage as PartnerLifecycleStage | null,
			crmStatus: user.crmStatus,
			emailVerified: user.emailVerified,
			phoneVerified: user.phoneVerified,
			hasProfile: Boolean(profile),
			completion,
			verificationStatus: profile?.verificationStatus ?? null,
			hasConnectedIntro: connectedIntro > 0,
		});
		return {
			lifecycleStage,
			waniConnectStatus: buildWaniConnectStatus({
				hasProfile: Boolean(profile),
				emailVerified: user.emailVerified,
				phoneVerified: user.phoneVerified,
				verificationStatus: profile?.verificationStatus ?? null,
				completion,
				crmStatus: user.crmStatus,
			}),
			addedAt: user.createdAt,
			addedByName: user.fullName,
		};
	}

	private async hasApprovedAdopt(managerId: string, profileId: string) {
		const adopt = await this.prisma.communityAdoptRequest.findUnique({
			where: {
				requestingManagerId_profileId: { requestingManagerId: managerId, profileId },
			},
		});
		return adopt?.status === 'APPROVED';
	}

	/** Manager IDs in any active network this CM belongs to (always includes self). */
	private async getNetworkManagerIds(cmId: string): Promise<string[]> {
		const memberships = await this.prisma.communityNetworkMember.findMany({
			where: {
				communityManagerId: cmId,
				network: { isActive: true },
			},
			select: { networkId: true },
		});
		const networkIds = [...new Set(memberships.map((m) => m.networkId))];
		if (networkIds.length === 0) {
			return [cmId];
		}
		const peers = await this.prisma.communityNetworkMember.findMany({
			where: {
				networkId: { in: networkIds },
				network: { isActive: true },
				communityManager: { isActive: true },
			},
			select: { communityManagerId: true },
		});
		const ids = new Set(peers.map((p) => p.communityManagerId));
		ids.add(cmId);
		return [...ids];
	}

	private async resolveReferralManagerScope(
		cmId: string,
		scope: 'mine' | 'network' | 'all' = 'mine',
	): Promise<string[]> {
		if (scope === 'mine') return [cmId];
		const networkIds = await this.getNetworkManagerIds(cmId);
		if (scope === 'network') {
			return networkIds.filter((id) => id !== cmId);
		}
		return networkIds;
	}

	private async assertCanViewReferredUser(
		cmId: string,
		referredByManagerId: string | null | undefined,
	) {
		if (!referredByManagerId) {
			throw new ForbiddenException('This profile is not a community referral');
		}
		if (referredByManagerId === cmId) return { isOwnReferral: true };
		const networkIds = await this.getNetworkManagerIds(cmId);
		if (!networkIds.includes(referredByManagerId)) {
			throw new ForbiddenException(
				'This profile is outside your community network',
			);
		}
		return { isOwnReferral: false };
	}

	private formatAlreadySignedUpMessage(groupName?: string | null) {
		if (groupName) {
			return `Already signed up via ${groupName}. Attribution stays with that community and cannot be changed.`;
		}
		return 'An account with this email or phone already exists';
	}

	private normalizeEmail(value: string): string {
		return value.trim().toLowerCase();
	}

	private normalizePhone(value: string): string {
		return value.replace(/\D/g, '');
	}

	private normalizeCountryCode(value?: string | null): string {
		const digits = (value || '91').replace(/\D/g, '');
		return digits || '91';
	}

	private parseOptionalDate(value?: string): Date | null {
		if (!value) return null;
		const parsed = new Date(value);
		if (Number.isNaN(parsed.getTime())) {
			throw new BadRequestException('Invalid date format');
		}
		return parsed;
	}

	private async issueTokens(user: User, meta: SessionRequestMeta = {}) {
		return this.authSessions.issueSessionTokens(this.jwtService, user, meta);
	}

	private safeUser(user: User) {
		const { passwordHash, ...safe } = user;
		return safe;
	}

	private calculateProfileCompletion(profile: {
		candidateFullName?: string | null;
		candidateEmail?: string | null;
		candidatePhone?: string | null;
		candidateGender?: string | null;
		candidateDateOfBirth?: Date | null;
		maritalStatus?: string | null;
		community?: string | null;
		gotra?: string | null;
		nativePlace?: string | null;
		currentCity?: string | null;
		about?: string | null;
		height?: string | null;
		diet?: string | null;
		occupation?: string | null;
		employmentStatus?: string | null;
		fatherName?: string | null;
		motherName?: string | null;
		educations?: unknown[];
	}): number {
		let score = 0;

		const step1Fields = [
			profile.candidateFullName,
			profile.candidateEmail || profile.candidatePhone,
			profile.candidateGender,
			profile.candidateDateOfBirth,
		];
		const step1Filled = step1Fields.filter(Boolean).length;
		score += (step1Filled / step1Fields.length) * 20;

		const step2Fields = [
			profile.community,
			profile.maritalStatus,
			profile.gotra,
			profile.nativePlace,
			profile.currentCity,
			profile.about,
		];
		const step2Filled = step2Fields.filter(Boolean).length;
		score += (step2Filled / step2Fields.length) * 20;

		const step3Fields = [profile.height, profile.diet];
		const step3Filled = step3Fields.filter(Boolean).length;
		score += (step3Filled / step3Fields.length) * 20;

		const step4HasOccupation = profile.occupation || profile.employmentStatus;
		const step4HasEducation = profile.educations && profile.educations.length > 0;
		const step4Total = 2;
		const step4Filled = (step4HasOccupation ? 1 : 0) + (step4HasEducation ? 1 : 0);
		score += (step4Filled / step4Total) * 20;

		const step5Fields = [profile.fatherName, profile.motherName];
		const step5Filled = step5Fields.filter(Boolean).length;
		score += (step5Filled / step5Fields.length) * 20;

		return Math.round(score);
	}

	// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Dashboard â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

	async getDashboard(userId: string) {
		const cm = await this.getCommunityManager(userId);

		const [totalReferrals, monthStart, referredUsers] = await Promise.all([
			this.prisma.user.count({
				where: { referredByManagerId: cm.id },
			}),
			(() => {
				const d = new Date();
				d.setDate(1);
				d.setHours(0, 0, 0, 0);
				return d;
			})(),
			this.prisma.user.findMany({
				where: { referredByManagerId: cm.id },
				include: {
					candidateProfile: {
						include: { educations: true },
					},
				},
				orderBy: { createdAt: 'desc' },
			}),
		]);

		const [
			introductionsFacilitated,
			successfulMatches,
			pendingIntros,
		] = await Promise.all([
			this.prisma.communityIntro.count({
				where: { requestingManagerId: cm.id },
			}),
			this.prisma.communityIntro.count({
				where: { requestingManagerId: cm.id, status: 'CONNECTED' },
			}),
			this.prisma.communityIntro.count({
				where: {
					requestingManagerId: cm.id,
					status: { in: ['PENDING', 'SHARED'] },
				},
			}),
		]);

		const referralsThisMonth = referredUsers.filter(
			(u) => u.createdAt >= monthStart,
		).length;

		const completionScores = referredUsers
			.filter((u) => u.candidateProfile)
			.map((u) => this.calculateProfileCompletion(u.candidateProfile!));

		const avgCompletion =
			completionScores.length > 0
				? Math.round(
						completionScores.reduce((a, b) => a + b, 0) /
							completionScores.length,
					)
				: 0;

		const scored = referredUsers.map((u) => {
			const completion = u.candidateProfile
				? this.calculateProfileCompletion(u.candidateProfile)
				: 0;
			const gender = u.candidateProfile?.candidateGender || u.gender || null;
			return {
				userId: u.id,
				fullName: u.fullName,
				email: u.email,
				phone: u.phone,
				profileId: u.candidateProfile?.id ?? null,
				createdAt: u.createdAt,
				completion,
				gender,
			};
		});

		const recentSignups = scored.slice(0, 5);
		const maleCount = scored.filter((u) => u.gender === 'Male').length;
		const femaleCount = scored.filter((u) => u.gender === 'Female').length;
		const completeCount = scored.filter((u) => u.completion >= 80).length;
		const incompleteCount = scored.filter((u) => u.completion < 80).length;
		const needsAttention = scored
			.filter((u) => u.completion < 80 && u.profileId)
			.sort((a, b) => a.completion - b.completion)
			.slice(0, 8);

		const [assignments, monthAttribution] = await Promise.all([
			this.prisma.communityReferralAssignment.findMany({
				where: { communityManagerId: cm.id },
				select: { referredUserId: true, dueAt: true },
			}),
			this.prisma.referralAttributionLog.findMany({
				where: {
					communityManagerId: cm.id,
					createdAt: { gte: monthStart },
				},
				select: { eventType: true },
			}),
		]);

		const alerts = this.buildReferralAlerts(referredUsers, assignments);
		const linkVisitsThisMonth = monthAttribution.filter(
			(l) => l.eventType === ReferralAttributionEventType.SLUG_VALIDATED,
		).length;
		const signupsThisMonth = monthAttribution.filter(
			(l) =>
				l.eventType === ReferralAttributionEventType.SIGNUP_ATTRIBUTED
				|| l.eventType === ReferralAttributionEventType.CRM_MANUAL_ADD,
		).length;

		const crmFlags = getCommunityCrmFlags();
		const profileBuckets = this.computePartnerProfileBuckets(referredUsers);
		const pendingAction =
			profileBuckets.needsInfo
			+ profileBuckets.incomplete
			+ profileBuckets.pendingVerification
			+ (alerts.staleNewCount || 0);

		const needsAction = this.buildPartnerNeedsAction({
			profileBuckets,
			alerts,
			pendingIntros,
		});

		return {
			groupName: cm.groupName,
			managerName: cm.user?.fullName ?? null,
			description: cm.description ?? null,
			totalReferrals,
			referralsThisMonth,
			avgCompletion,
			recentSignups,
			maleCount,
			femaleCount,
			completeCount,
			incompleteCount,
			needsAttention,
			alerts,
			communityImpact: {
				profilesContributed: totalReferrals,
				introductionsFacilitated,
				successfulMatches,
			},
			profileBuckets: {
				...profileBuckets,
				pendingAction,
			},
			needsAction,
			atGlance: {
				totalProfiles: totalReferrals,
				activeProfiles: profileBuckets.active,
				newThisMonth: referralsThisMonth,
				pendingAction,
				successfulMatches,
			},
			funnelThisMonth: {
				linkVisits: linkVisitsThisMonth,
				signupsComplete: signupsThisMonth,
				conversionPct:
					linkVisitsThisMonth > 0
						? Math.round((signupsThisMonth / linkVisitsThisMonth) * 100)
						: null,
			},
			features: {
				v2Enabled: crmFlags.v2Enabled,
				manualAdd: crmFlags.manualAdd,
				analytics: crmFlags.analytics,
				bulkCrm: crmFlags.bulkCrm,
			},
		};
	}

	async getAnalytics(userId: string, days = 30) {
		const cm = await this.getCommunityManager(userId);
		const windowDays = Math.min(Math.max(days, 7), 365);
		const since = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);

		const [referredUsers, attributionLogs, assignments, statusAudits] =
			await Promise.all([
				this.prisma.user.findMany({
					where: { referredByManagerId: cm.id },
					include: {
						candidateProfile: { include: { educations: true } },
					},
					orderBy: { createdAt: 'desc' },
				}),
				this.prisma.referralAttributionLog.findMany({
					where: {
						communityManagerId: cm.id,
						createdAt: { gte: since },
					},
					orderBy: { createdAt: 'asc' },
				}),
				this.prisma.communityReferralAssignment.findMany({
					where: { communityManagerId: cm.id },
					include: {
						assignee: { select: { id: true, fullName: true } },
					},
				}),
				this.prisma.communityCrmAuditLog.findMany({
					where: {
						communityManagerId: cm.id,
						action: 'UPDATE_CRM_STATUS',
						createdAt: { gte: since },
					},
					select: { entityId: true, createdAt: true, meta: true },
					orderBy: { createdAt: 'asc' },
				}),
			]);

		const linkVisits = attributionLogs.filter(
			(l) => l.eventType === ReferralAttributionEventType.SLUG_VALIDATED,
		).length;
		const signupsComplete = attributionLogs.filter(
			(l) =>
				l.eventType === ReferralAttributionEventType.SIGNUP_ATTRIBUTED
				|| l.eventType === ReferralAttributionEventType.CRM_MANUAL_ADD,
		).length;

		const completionBuckets = { low: 0, medium: 0, high: 0, unknown: 0 };
		const crmStatusCounts: Record<string, number> = {};
		const signupsByMonth: Record<string, number> = {};

		for (const user of referredUsers) {
			const status = String(user.crmStatus || 'NEW');
			crmStatusCounts[status] = (crmStatusCounts[status] || 0) + 1;

			const monthKey = user.createdAt.toISOString().slice(0, 7);
			signupsByMonth[monthKey] = (signupsByMonth[monthKey] || 0) + 1;

			if (!user.candidateProfile) {
				completionBuckets.unknown += 1;
				continue;
			}
			const completion = this.calculateProfileCompletion(user.candidateProfile);
			if (completion < 40) completionBuckets.low += 1;
			else if (completion < 80) completionBuckets.medium += 1;
			else completionBuckets.high += 1;
		}

		const sourceCounts: Record<string, number> = {};
		for (const log of attributionLogs) {
			if (
				log.eventType !== ReferralAttributionEventType.SIGNUP_ATTRIBUTED
				&& log.eventType !== ReferralAttributionEventType.CRM_MANUAL_ADD
			) {
				continue;
			}
			const key = log.source || ReferralAttributionSource.SIGNUP_REF;
			sourceCounts[key] = (sourceCounts[key] || 0) + 1;
		}

		const now = Date.now();
		const assignedIds = new Set(assignments.map((a) => a.referredUserId));
		const overdueAssignments = assignments.filter(
			(a) => a.dueAt && a.dueAt.getTime() < now,
		);
		const dueSoonAssignments = assignments.filter(
			(a) =>
				a.dueAt
				&& a.dueAt.getTime() >= now
				&& a.dueAt.getTime() < now + 7 * 24 * 60 * 60 * 1000,
		);

		const firstContactByUser = new Map<string, Date>();
		for (const audit of statusAudits) {
			if (!audit.entityId) continue;
			const meta = audit.meta as { crmStatus?: string } | null;
			if (meta?.crmStatus !== 'CONTACTED') continue;
			if (!firstContactByUser.has(audit.entityId)) {
				firstContactByUser.set(audit.entityId, audit.createdAt);
			}
		}

		const contactLagHours: number[] = [];
		for (const user of referredUsers) {
			const contactedAt = firstContactByUser.get(user.id);
			if (!contactedAt) continue;
			const lagMs = contactedAt.getTime() - user.createdAt.getTime();
			if (lagMs >= 0) contactLagHours.push(lagMs / 3600000);
		}
		const avgContactLagHours =
			contactLagHours.length > 0
				? Math.round(
						contactLagHours.reduce((a, b) => a + b, 0) / contactLagHours.length,
					)
				: null;

		const alerts = this.buildReferralAlerts(referredUsers, assignments);

		const cohortByMonth = Object.entries(signupsByMonth)
			.sort(([a], [b]) => a.localeCompare(b))
			.map(([month, count]) => ({ month, count }));

		const profileIds = referredUsers
			.map((u) => u.candidateProfile?.id)
			.filter((id): id is string => Boolean(id));
		const referredUserIds = referredUsers.map((u) => u.id);

		const [
			profileViews,
			interestsReceived,
			interestsSent,
			introductions,
			successfulMatches,
		] = await Promise.all([
			profileIds.length
				? this.prisma.profileVisit.count({
						where: { targetProfileId: { in: profileIds } },
					})
				: Promise.resolve(0),
			profileIds.length
				? this.prisma.profileInteraction.count({
						where: {
							targetProfileId: { in: profileIds },
							type: 'INTEREST',
						},
					})
				: Promise.resolve(0),
			referredUserIds.length
				? this.prisma.profileInteraction.count({
						where: {
							actorUserId: { in: referredUserIds },
							type: 'INTEREST',
						},
					})
				: Promise.resolve(0),
			this.prisma.communityIntro.count({
				where: { requestingManagerId: cm.id },
			}),
			this.prisma.communityIntro.count({
				where: { requestingManagerId: cm.id, status: 'CONNECTED' },
			}),
		]);

		let claimed = 0;
		let completed = 0;
		let verified = 0;
		let active = 0;
		const lifecycleCounts: Record<string, number> = {};

		for (const user of referredUsers) {
			const profile = user.candidateProfile;
			const completion = profile
				? this.calculateProfileCompletion(profile)
				: 0;
			if (profile) claimed += 1;
			if (completion >= 80) completed += 1;
			if (profile?.verificationStatus === 'APPROVED') verified += 1;
			if (
				user.crmStatus === CrmReferralStatus.READY_TO_MATCH
				|| (completion >= 80 && profile?.verificationStatus === 'APPROVED')
			) {
				active += 1;
			}
			const stage = computePartnerLifecycle({
				partnerLifecycleStage: user.partnerLifecycleStage as PartnerLifecycleStage | null,
				crmStatus: user.crmStatus,
				emailVerified: user.emailVerified,
				phoneVerified: user.phoneVerified,
				hasProfile: Boolean(profile),
				completion,
				verificationStatus: profile?.verificationStatus ?? null,
			});
			lifecycleCounts[stage] = (lifecycleCounts[stage] || 0) + 1;
		}

		const profileFunnel = [
			{ stage: 'Added', count: referredUsers.length },
			{ stage: 'Claimed', count: claimed },
			{ stage: 'Completed', count: completed },
			{ stage: 'Verified', count: verified },
			{ stage: 'Active', count: active },
			{ stage: 'Introductions', count: introductions },
			{ stage: 'Successful matches', count: successfulMatches },
		];

		return {
			groupName: cm.groupName,
			windowDays,
			generatedAt: new Date().toISOString(),
			funnel: {
				linkVisits,
				signupsComplete,
				conversionPct:
					linkVisits > 0 ? Math.round((signupsComplete / linkVisits) * 100) : null,
			},
			partnerPerformance: {
				profilesContributed: referredUsers.length,
				active,
				claimed,
				verified,
				profileViews,
				interestsReceived,
				interestsSent,
				introductions,
				successfulMatches,
				profileFunnel,
				lifecycleCounts,
			},
			completionBuckets,
			crmStatusCounts,
			assignments: {
				total: assignments.length,
				overdue: overdueAssignments.length,
				dueSoon: dueSoonAssignments.length,
				unassigned: referredUsers.filter((u) => !assignedIds.has(u.id)).length,
				overdueItems: overdueAssignments.slice(0, 10).map((a) => ({
					referredUserId: a.referredUserId,
					assigneeName: a.assignee.fullName,
					dueAt: a.dueAt,
				})),
			},
			sourceCounts: Object.entries(sourceCounts).map(([source, count]) => ({
				source,
				count,
			})),
			cohortByMonth,
			sla: {
				avgHoursToContacted: avgContactLagHours,
				contactedCount: contactLagHours.length,
			},
			alerts,
			totalReferrals: referredUsers.length,
		};
	}

	private computePartnerProfileBuckets(
		referredUsers: Array<{
			crmStatus: CrmReferralStatus | null;
			candidateProfile: {
				verificationStatus?: string;
				educations?: unknown[];
			} | null;
		}>,
	) {
		const buckets = {
			new: 0,
			needsInfo: 0,
			incomplete: 0,
			pendingVerification: 0,
			active: 0,
			inactive: 0,
			matched: 0,
		};

		for (const user of referredUsers) {
			const status = user.crmStatus || CrmReferralStatus.NEW;
			const profile = user.candidateProfile;
			const completion = profile
				? this.calculateProfileCompletion(profile as any)
				: 0;
			const verified =
				profile?.verificationStatus === 'APPROVED';

			if (status === CrmReferralStatus.CLOSED) {
				buckets.matched += 1;
				continue;
			}
			if (status === CrmReferralStatus.ON_HOLD) {
				buckets.inactive += 1;
				continue;
			}
			if (status === CrmReferralStatus.READY_TO_MATCH) {
				buckets.active += 1;
				continue;
			}

			if (!profile || completion < 40) {
				buckets.incomplete += 1;
				continue;
			}
			if (completion < 80) {
				buckets.needsInfo += 1;
				continue;
			}
			if (!verified) {
				buckets.pendingVerification += 1;
				continue;
			}
			if (
				status === CrmReferralStatus.NEW
				|| status === CrmReferralStatus.CONTACTED
			) {
				buckets.new += 1;
				continue;
			}
			if (status === CrmReferralStatus.PROFILE_IN_PROGRESS) {
				buckets.needsInfo += 1;
				continue;
			}
			buckets.active += 1;
		}

		return buckets;
	}

	private buildPartnerNeedsAction(input: {
		profileBuckets: ReturnType<CommunityManagerService['computePartnerProfileBuckets']>;
		alerts: ReturnType<CommunityManagerService['buildReferralAlerts']>;
		pendingIntros: number;
	}) {
		const items: Array<{
			kind: string;
			count: number;
			title: string;
			description: string;
			href: string;
			actionLabel: string;
		}> = [];

		if (input.profileBuckets.needsInfo > 0) {
			items.push({
				kind: 'needs_info',
				count: input.profileBuckets.needsInfo,
				title: `${input.profileBuckets.needsInfo} profile${input.profileBuckets.needsInfo === 1 ? '' : 's'} need information`,
				description:
					'Biodata is missing education, occupation, or preferences.',
				href: '/community/profiles?bucket=pending',
				actionLabel: 'Review profiles',
			});
		}
		if (input.profileBuckets.incomplete > 0) {
			items.push({
				kind: 'incomplete',
				count: input.profileBuckets.incomplete,
				title: `${input.profileBuckets.incomplete} profile${input.profileBuckets.incomplete === 1 ? '' : 's'} haven't completed registration`,
				description: 'Invite them to claim and finish their profile.',
				href: '/community/profiles?bucket=incomplete',
				actionLabel: 'Send reminders',
			});
		}
		if (input.alerts.staleNewCount > 0) {
			items.push({
				kind: 'stale_new',
				count: input.alerts.staleNewCount,
				title: `${input.alerts.staleNewCount} new member${input.alerts.staleNewCount === 1 ? '' : 's'} awaiting contact`,
				description: 'Reach out so they know how to get started.',
				href: '/community/follow-ups',
				actionLabel: 'View follow-ups',
			});
		}
		if (input.pendingIntros > 0) {
			items.push({
				kind: 'intro_followup',
				count: input.pendingIntros,
				title: `${input.pendingIntros} introduction${input.pendingIntros === 1 ? '' : 's'} need follow-up`,
				description: 'Check responses and nudge families if needed.',
				href: '/community/intros',
				actionLabel: 'View introductions',
			});
		}
		if (input.profileBuckets.active > 0) {
			items.push({
				kind: 'potential_matches',
				count: input.profileBuckets.active,
				title: 'Active profiles ready for matchmaking',
				description:
					'Wani Connect can suggest suitable candidates across the network.',
				href: '/community/match',
				actionLabel: 'Review matches',
			});
		}

		return items.slice(0, 6);
	}

	private buildReferralAlerts(
		referredUsers: Array<{
			id: string;
			fullName: string | null;
			createdAt: Date;
			crmStatus: CrmReferralStatus | null;
			candidateProfile: { id: string; educations?: unknown[] } | null;
		}>,
		assignments: Array<{ referredUserId: string; dueAt: Date | null }>,
	) {
		const now = Date.now();
		const staleMs = 7 * 24 * 60 * 60 * 1000;
		const assignedIds = new Set(assignments.map((a) => a.referredUserId));
		const overdueCount = assignments.filter(
			(a) => a.dueAt && a.dueAt.getTime() < now,
		).length;

		const staleNewAll = referredUsers.filter(
			(u) =>
				(!u.crmStatus || u.crmStatus === CrmReferralStatus.NEW)
				&& u.createdAt.getTime() < now - staleMs,
		);
		const staleNew = staleNewAll.slice(0, 8).map((u) => ({
			userId: u.id,
			fullName: u.fullName,
			profileId: u.candidateProfile?.id ?? null,
			daysSinceSignup: Math.floor((now - u.createdAt.getTime()) / 86400000),
			kind: 'stale_new',
		}));

		const lowCompletionAll = referredUsers.filter((u) => {
			if (!u.candidateProfile) return false;
			return this.calculateProfileCompletion(u.candidateProfile as any) < 40;
		});
		const lowCompletion = lowCompletionAll.slice(0, 8).map((u) => ({
			userId: u.id,
			fullName: u.fullName,
			profileId: u.candidateProfile?.id ?? null,
			completion: this.calculateProfileCompletion(u.candidateProfile as any),
			kind: 'low_completion',
		}));

		return {
			staleNewCount: staleNewAll.length,
			overdueAssignments: overdueCount,
			unassigned: referredUsers.filter((u) => !assignedIds.has(u.id)).length,
			lowCompletionCount: lowCompletionAll.length,
			items: [...staleNew, ...lowCompletion].slice(0, 12),
		};
	}

	// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Referrals â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

	async getReferrals(userId: string, query: ReferralListQueryDto) {
		const cm = await this.getCommunityManager(userId);

		const page = query.page || 1;
		const limit = query.limit || 20;
		const skip = (page - 1) * limit;
		const scope = query.scope || 'mine';

		let managerIds = await this.resolveReferralManagerScope(cm.id, scope);
		if (query.originManagerId) {
			if (!managerIds.includes(query.originManagerId)) {
				throw new ForbiddenException(
					'originManagerId is outside your visible network',
				);
			}
			managerIds = [query.originManagerId];
		}

		// Empty network scope â†’ empty list (not an error)
		if (managerIds.length === 0) {
			return { items: [], total: 0, page, limit, scope };
		}

		const searchFilter = query.search
			? {
					OR: [
						{ fullName: { contains: query.search, mode: 'insensitive' as const } },
						{ email: { contains: query.search, mode: 'insensitive' as const } },
						{ phone: { contains: query.search } },
					],
				}
			: {};

		const profileFilter: Record<string, any> = {};
		if (query.gender) {
			profileFilter.candidateGender = query.gender;
		}
		if (query.maritalStatus) {
			profileFilter.maritalStatus = query.maritalStatus;
		}
		if (query.community) {
			profileFilter.community = { contains: query.community, mode: 'insensitive' as const };
		}

		const hasProfileFilter = Object.keys(profileFilter).length > 0;

		const where = {
			referredByManagerId: { in: managerIds },
			...(query.crmStatus
				? { crmStatus: query.crmStatus as CrmReferralStatus }
				: {}),
			...searchFilter,
			...(hasProfileFilter ? { candidateProfile: profileFilter } : {}),
		};

		const [users, total] = await Promise.all([
			this.prisma.user.findMany({
				where,
				include: {
					candidateProfile: {
						include: {
							educations: true,
							photos: { take: 1, orderBy: { sortOrder: 'asc' as const } },
						},
					},
					referredByManager: {
						select: { id: true, groupName: true, slug: true },
					},
				},
				orderBy: { createdAt: 'desc' },
				skip,
				take: limit,
			}),
			this.prisma.user.count({ where }),
		]);

		const profileIds = users
			.map((u) => u.candidateProfile?.id)
			.filter((id): id is string => Boolean(id));
		const approvedAdopts =
			profileIds.length > 0
				? await this.prisma.communityAdoptRequest.findMany({
						where: {
							requestingManagerId: cm.id,
							profileId: { in: profileIds },
							status: 'APPROVED',
						},
						select: { profileId: true },
					})
				: [];
		const adoptedSet = new Set(approvedAdopts.map((a) => a.profileId));

		const items = users.map((u) => {
			const completion = u.candidateProfile
				? this.calculateProfileCompletion(u.candidateProfile)
				: 0;
			const isOwnReferral = u.referredByManagerId === cm.id;
			const profileId = u.candidateProfile?.id ?? null;
			const adopted = profileId ? adoptedSet.has(profileId) : false;
			const canSeeContact = isOwnReferral || adopted;
			const profile = u.candidateProfile;
			const lifecycleStage = computePartnerLifecycle({
				partnerLifecycleStage: u.partnerLifecycleStage as PartnerLifecycleStage | null,
				crmStatus: u.crmStatus,
				emailVerified: u.emailVerified,
				phoneVerified: u.phoneVerified,
				hasProfile: Boolean(profile),
				completion,
				verificationStatus: profile?.verificationStatus ?? null,
			});
			return {
				userId: u.id,
				fullName: u.fullName,
				email: canSeeContact ? u.email : null,
				phone: canSeeContact ? u.phone : null,
				contactHidden: !canSeeContact,
				adopted,
				profileId,
				profilePhoto: profile?.photos?.[0]?.url ?? null,
				createdAt: u.createdAt,
				completion,
				age: profile?.candidateDateOfBirth
					? this.ageFromDob(profile.candidateDateOfBirth)
					: null,
				occupation: profile?.occupation ?? null,
				education: educationSummary(profile),
				lifecycleStage,
				gender: profile?.candidateGender || u.gender,
				maritalStatus: profile?.maritalStatus ?? null,
				community: profile?.community ?? null,
				currentCity: profile?.currentCity ?? null,
				crmStatus: u.crmStatus,
				isOwnReferral,
				originManager: u.referredByManager
					? {
							id: u.referredByManager.id,
							groupName: u.referredByManager.groupName,
							slug: u.referredByManager.slug,
						}
					: null,
			};
		});

		const filtered =
			query.completionFilter === 'complete'
				? items.filter((i) => i.completion >= 80)
				: query.completionFilter === 'incomplete'
					? items.filter((i) => i.completion < 80)
					: items;

		return { items: filtered, total, page, limit, scope };
	}

	async getReferralProfile(userId: string, profileId: string) {
		const cm = await this.getCommunityManager(userId);

		const profile = await this.prisma.profile.findUnique({
			where: { id: profileId },
			include: this.profileInclude,
		});

		if (!profile) {
			throw new NotFoundException('Profile not found');
		}

		const candidateUser = profile.candidateUser;
		if (!candidateUser) {
			throw new NotFoundException('Profile has no linked candidate');
		}

		const fullUser = await this.prisma.user.findUnique({
			where: { id: candidateUser.id },
			select: {
				referredByManagerId: true,
				crmStatus: true,
				email: true,
				phone: true,
				phoneCountryCode: true,
				referredByManager: {
					select: { id: true, groupName: true, slug: true },
				},
			},
		});

		const { isOwnReferral } = await this.assertCanViewReferredUser(
			cm.id,
			fullUser?.referredByManagerId,
		);

		const adopted = await this.hasApprovedAdopt(cm.id, profileId);
		const canSeeContact = isOwnReferral || adopted;

		const editPermission = isOwnReferral
			? await this.prisma.profileEditPermission.findUnique({
					where: {
						managerId_profileId: { managerId: cm.id, profileId },
					},
				})
			: null;

		const adoptRequest = await this.prisma.communityAdoptRequest.findUnique({
			where: {
				requestingManagerId_profileId: {
					requestingManagerId: cm.id,
					profileId,
				},
			},
		});

		const notes = await this.prisma.managerProfileNote.findMany({
			where: { profileId },
			orderBy: { createdAt: 'desc' },
			include: {
				manager: { select: { id: true, groupName: true, slug: true } },
			},
			take: 50,
		});

		const maskedCandidateUser = canSeeContact
			? candidateUser
			: {
					...candidateUser,
					email: null,
					phone: null,
				};

		const attributionLineage = await this.referralAttribution.getLineageForUser(candidateUser.id);

		const mappedNotes = notes.map((n) => ({
			id: n.id,
			body: n.body,
			createdAt: n.createdAt,
			updatedAt: n.updatedAt,
			manager: n.manager,
			isMine: n.managerId === cm.id,
		}));

		const historyTimeline = await this.buildReferralHistoryTimeline(
			profileId,
			candidateUser.id,
			mappedNotes,
			attributionLineage,
		);

		const lifecycleCtx = await this.resolveReferralLifecycleContext(
			candidateUser.id,
			profile,
		);

		return {
			...profile,
			candidateUser: maskedCandidateUser,
			candidateEmail: canSeeContact ? profile.candidateEmail : null,
			candidatePhone: canSeeContact ? profile.candidatePhone : null,
			contactHidden: !canSeeContact,
			isOwnReferral,
			adopted,
			adoptRequest: adoptRequest
				? {
						id: adoptRequest.id,
						status: adoptRequest.status,
						requestedAt: adoptRequest.requestedAt,
						respondedAt: adoptRequest.respondedAt,
					}
				: null,
			canRequestAdopt: !isOwnReferral && !adopted,
			canRequestEdit: isOwnReferral,
			canUpdateCrmStatus: isOwnReferral,
			orgRole: cm.orgRole,
			crmStatus: fullUser?.crmStatus ?? CrmReferralStatus.NEW,
			lifecycleStage: lifecycleCtx.lifecycleStage,
			waniConnectStatus: lifecycleCtx.waniConnectStatus,
			sourceAttribution: {
				communityName: fullUser?.referredByManager?.groupName ?? cm.groupName,
				addedBy: lifecycleCtx.addedByName,
				addedAt: lifecycleCtx.addedAt,
			},
			originManager: fullUser?.referredByManager
				? {
						id: fullUser.referredByManager.id,
						groupName: fullUser.referredByManager.groupName,
						slug: fullUser.referredByManager.slug,
					}
				: null,
			editPermission: editPermission
				? {
						id: editPermission.id,
						status: editPermission.status,
						expiresAt: editPermission.expiresAt,
						requestedAt: editPermission.requestedAt,
						respondedAt: editPermission.respondedAt,
					}
				: null,
			notes: mappedNotes,
			completion: this.calculateProfileCompletion(profile as any),
			attributionLineage,
			historyTimeline,
		};
	}

	async createManualReferral(userId: string, dto: CreateManualReferralDto) {
		const cm = await this.getCommunityManager(userId);
		const isSelfFlow = !dto.profileFor || dto.profileFor === 'Self';
		const attributionOpts = {
			referralAttributionSource: ReferralAttributionSource.CRM_MANUAL,
			attributionActorUserId: userId,
		};
		const communityPatch = dto.community?.trim()
			? { community: dto.community.trim() }
			: {};

		if (isSelfFlow) {
			if (!dto.phone?.trim()) {
				throw new BadRequestException('Candidate WhatsApp number is required');
			}
			if (!dto.name?.trim() && !(dto.firstName?.trim() && dto.lastName?.trim())) {
				throw new BadRequestException('Candidate name is required');
			}

			const result = await this.authService.signupSelf(
				{
					firstName: dto.firstName,
					lastName: dto.lastName,
					name: dto.name,
					email: dto.email,
					phone: dto.phone!,
					phoneCountryCode: dto.phoneCountryCode,
					gender: dto.gender,
					dob: dto.dob,
					password: dto.password,
					referralSlug: cm.slug,
					phoneProof: 'community-crm-manual',
					legalConsentAccepted: true,
				},
				{
					attestedByStaff: true,
					requireProofs: false,
					issueSession: false,
					...attributionOpts,
				},
			);

			if (Object.keys(communityPatch).length > 0) {
				await this.prisma.profile.update({
					where: { id: result.profileId },
					data: communityPatch,
				});
			}

			const frontendBaseUrl =
				process.env.FRONTEND_BASE_URL ||
				process.env.FRONTEND_URL ||
				'http://localhost:3000';
			const loginUrl = `${frontendBaseUrl}/login`;

			return {
				profileId: result.profileId,
				userId: result.user.id,
				flow: 'self' as const,
				fullName: result.user.fullName,
				phone: dto.phone,
				loginUrl,
				whatsappSuggested: dto.sendWhatsAppInvite !== false,
			};
		}

		if (!dto.creatorPhone?.trim()) {
			throw new BadRequestException('Creator WhatsApp number is required');
		}
		if (
			!dto.creatorName?.trim()
			&& !(dto.creatorFirstName?.trim() && dto.creatorLastName?.trim())
		) {
			throw new BadRequestException('Creator name is required');
		}
		if (!dto.creatorRelation?.trim()) {
			throw new BadRequestException('Creator relation is required');
		}
		if (dto.profileFor === 'Other' && !dto.profileForOther?.trim()) {
			throw new BadRequestException('Profile relation details are required for Other');
		}

		const result = await this.authService.signupCreatorAttested(
			{
				creatorFirstName: dto.creatorFirstName,
				creatorLastName: dto.creatorLastName,
				creatorName: dto.creatorName,
				creatorPhone: dto.creatorPhone!,
				creatorPhoneCountryCode: dto.creatorPhoneCountryCode,
				creatorEmail: dto.creatorEmail,
				creatorGender: dto.creatorGender,
				creatorRelation: dto.creatorRelation,
				password: dto.password,
				profileFor: dto.profileFor,
				profileForOther: dto.profileForOther,
				firstName: dto.firstName,
				lastName: dto.lastName,
				name: dto.name?.trim() || 'Pending Candidate',
				phone: dto.phone?.trim() || '0000000000',
				phoneCountryCode: dto.phoneCountryCode,
				email: dto.email,
				gender: dto.gender,
				dob: dto.dob,
				referralSlug: cm.slug,
				phoneProof: 'community-crm-manual',
				legalConsentAccepted: true,
			},
			{
				issueSession: false,
				sendInviteWhatsApp: dto.sendWhatsAppInvite !== false && Boolean(dto.phone?.trim()),
				sendInviteEmail: false,
				...attributionOpts,
			},
		);

		if (Object.keys(communityPatch).length > 0) {
			await this.prisma.profile.update({
				where: { id: result.profileId },
				data: communityPatch,
			});
		}

		const frontendBaseUrl =
			process.env.FRONTEND_BASE_URL ||
			process.env.FRONTEND_URL ||
			'http://localhost:3000';
		const inviteUrl = result.inviteToken
			? `${frontendBaseUrl}/invite?t=${encodeURIComponent(result.inviteToken)}`
			: null;

		return {
			profileId: result.profileId,
			userId: result.user.id,
			flow: 'creator' as const,
			fullName: dto.name || dto.firstName,
			inviteToken: result.inviteToken,
			inviteUrl,
			whatsappSent: dto.sendWhatsAppInvite !== false && Boolean(dto.phone),
		};
	}

	async listNetworkPeers(userId: string) {
		const cm = await this.getCommunityManager(userId);
		const ids = await this.getNetworkManagerIds(cm.id);
		const peers = await this.prisma.communityManager.findMany({
			where: { id: { in: ids }, isActive: true },
			select: {
				id: true,
				groupName: true,
				slug: true,
				_count: { select: { referredUsers: true } },
			},
			orderBy: { groupName: 'asc' },
		});
		return {
			peers: peers.map((p) => ({
				id: p.id,
				groupName: p.groupName,
				slug: p.slug,
				referralCount: p._count.referredUsers,
				isSelf: p.id === cm.id,
			})),
		};
	}

	async addProfileNote(
		userId: string,
		profileId: string,
		dto: CreateManagerNoteDto,
	) {
		const cm = await this.getCommunityManager(userId);
		const profile = await this.prisma.profile.findUnique({
			where: { id: profileId },
			select: { id: true, candidateUserId: true },
		});
		if (!profile?.candidateUserId) {
			throw new NotFoundException('Profile not found');
		}
		const fullUser = await this.prisma.user.findUnique({
			where: { id: profile.candidateUserId },
			select: { referredByManagerId: true },
		});
		await this.assertCanViewReferredUser(cm.id, fullUser?.referredByManagerId);

		const note = await this.prisma.managerProfileNote.create({
			data: {
				managerId: cm.id,
				profileId,
				body: dto.body.trim(),
			},
			include: {
				manager: { select: { id: true, groupName: true, slug: true } },
			},
		});

		await this.writeAudit(cm.id, userId, 'ADD_NOTE', 'Profile', profileId);

		return {
			id: note.id,
			body: note.body,
			createdAt: note.createdAt,
			manager: note.manager,
			isMine: true,
		};
	}

	async updateCrmStatus(
		userId: string,
		profileId: string,
		dto: UpdateCrmStatusDto,
	) {
		const cm = await this.getCommunityManager(userId);
		const profile = await this.prisma.profile.findUnique({
			where: { id: profileId },
			select: { candidateUserId: true },
		});
		if (!profile?.candidateUserId) {
			throw new NotFoundException('Profile not found');
		}
		const fullUser = await this.prisma.user.findUnique({
			where: { id: profile.candidateUserId },
			select: { referredByManagerId: true },
		});
		if (fullUser?.referredByManagerId !== cm.id) {
			throw new ForbiddenException(
				'Only the originating community manager can update CRM status',
			);
		}

		const updated = await this.prisma.user.update({
			where: { id: profile.candidateUserId },
			data: { crmStatus: dto.crmStatus as CrmReferralStatus },
			select: { id: true, crmStatus: true },
		});

		await this.writeAudit(cm.id, userId, 'UPDATE_CRM_STATUS', 'User', profile.candidateUserId, {
			crmStatus: dto.crmStatus,
		});

		return updated;
	}

	async updateBulkCrmStatus(userId: string, dto: BulkCrmStatusDto) {
		const cm = await this.getCommunityManager(userId);
		const uniqueUserIds = [...new Set((dto.userIds || []).filter(Boolean))];
		if (uniqueUserIds.length === 0) {
			throw new BadRequestException('At least one referral user id is required');
		}
		if (uniqueUserIds.length > 100) {
			throw new BadRequestException('You can update up to 100 referrals in one request');
		}

		const users = await this.prisma.user.findMany({
			where: { id: { in: uniqueUserIds } },
			select: { id: true, referredByManagerId: true },
		});
		const forbidden = users.filter((u) => u.referredByManagerId !== cm.id).map((u) => u.id);
		if (forbidden.length > 0) {
			throw new ForbiddenException('Bulk status updates are only allowed for your own referrals');
		}
		const foundIds = new Set(users.map((u) => u.id));
		const missingIds = uniqueUserIds.filter((id) => !foundIds.has(id));
		if (missingIds.length > 0) {
			throw new NotFoundException(`Unknown referral ids: ${missingIds.join(', ')}`);
		}

		const result = await this.prisma.user.updateMany({
			where: { id: { in: uniqueUserIds }, referredByManagerId: cm.id },
			data: { crmStatus: dto.crmStatus as CrmReferralStatus },
		});

		await this.writeAudit(cm.id, userId, 'UPDATE_CRM_STATUS', 'User', undefined, {
			bulk: true,
			crmStatus: dto.crmStatus,
			userIds: uniqueUserIds,
			updatedCount: result.count,
		});
		return { updatedCount: result.count, crmStatus: dto.crmStatus };
	}

	// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Team seats (V2) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

	async listTeam(userId: string) {
		const cm = await this.getCommunityManager(userId);
		const members = await this.prisma.communityOrgMember.findMany({
			where: { communityManagerId: cm.id },
			include: {
				user: {
					select: {
						id: true,
						fullName: true,
						email: true,
						phone: true,
						isActive: true,
						createdAt: true,
					},
				},
			},
			orderBy: { createdAt: 'asc' },
		});

		return {
			orgRole: cm.orgRole,
			owner: {
				userId: cm.userId,
				fullName: cm.user?.fullName,
				email: (cm.user as { email?: string } | undefined)?.email,
				role: 'ADMIN',
				isOwner: true,
			},
			members: members.map((m) => ({
				id: m.id,
				userId: m.userId,
				role: m.role,
				isActive: m.isActive,
				fullName: m.user.fullName,
				email: m.user.email,
				phone: m.user.phone,
				createdAt: m.createdAt,
			})),
		};
	}

	async addTeamMember(
		userId: string,
		dto: {
			fullName: string;
			email: string;
			phone?: string;
			password: string;
			role?: 'ADMIN' | 'STAFF';
		},
	) {
		const cm = await this.getCommunityManager(userId);
		this.assertOrgAdmin(cm);

		const email = this.normalizeEmail(dto.email);
		const existing = await this.prisma.user.findFirst({ where: { email } });
		if (existing) {
			throw new BadRequestException('A user with this email already exists');
		}

		const passwordHash = await bcrypt.hash(dto.password, 10);
		const phone = dto.phone ? this.normalizePhone(dto.phone) : null;

		const result = await this.prisma.$transaction(async (tx) => {
			const user = await tx.user.create({
				data: {
					role: Role.COMMUNITY_MANAGER,
					fullName: dto.fullName.trim(),
					email,
					phone,
					phoneCountryCode: phone ? '91' : null,
					passwordHash,
					isActive: true,
				},
			});
			const member = await tx.communityOrgMember.create({
				data: {
					communityManagerId: cm.id,
					userId: user.id,
					role: (dto.role || 'STAFF') as any,
				},
			});
			return { user, member };
		});

		return {
			id: result.member.id,
			userId: result.user.id,
			email: result.user.email,
			fullName: result.user.fullName,
			role: result.member.role,
		};
	}

	async removeTeamMember(userId: string, memberId: string) {
		const cm = await this.getCommunityManager(userId);
		this.assertOrgAdmin(cm);
		const member = await this.prisma.communityOrgMember.findFirst({
			where: { id: memberId, communityManagerId: cm.id },
		});
		if (!member) throw new NotFoundException('Team member not found');
		await this.prisma.communityOrgMember.update({
			where: { id: memberId },
			data: { isActive: false },
		});
		await this.prisma.user.update({
			where: { id: member.userId },
			data: { isActive: false },
		});
		return { message: 'Team member deactivated' };
	}

	// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Adopt (V2) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

	async requestAdopt(userId: string, profileId: string) {
		const cm = await this.getCommunityManager(userId);
		const profile = await this.prisma.profile.findUnique({
			where: { id: profileId },
			select: { id: true, candidateUserId: true, candidateFullName: true },
		});
		if (!profile?.candidateUserId) throw new NotFoundException('Profile not found');

		const fullUser = await this.prisma.user.findUnique({
			where: { id: profile.candidateUserId },
			select: { referredByManagerId: true },
		});
		const { isOwnReferral } = await this.assertCanViewReferredUser(
			cm.id,
			fullUser?.referredByManagerId,
		);
		if (isOwnReferral) {
			throw new BadRequestException('You already own this referral attribution');
		}

		const existing = await this.prisma.communityAdoptRequest.findUnique({
			where: {
				requestingManagerId_profileId: {
					requestingManagerId: cm.id,
					profileId,
				},
			},
		});
		if (existing?.status === 'APPROVED') {
			throw new BadRequestException('Already adopted');
		}
		if (existing?.status === 'PENDING') {
			throw new BadRequestException('Adopt request already pending');
		}

		const request = existing
			? await this.prisma.communityAdoptRequest.update({
					where: { id: existing.id },
					data: { status: 'PENDING', requestedAt: new Date(), respondedAt: null },
				})
			: await this.prisma.communityAdoptRequest.create({
					data: {
						requestingManagerId: cm.id,
						profileId,
						status: 'PENDING',
					},
				});

		try {
			await this.notificationsService.createInboxNotification({
				userId: profile.candidateUserId,
				type: NotificationType.ADOPT_REQUEST,
				title: 'Community adopt request',
				message: `${cm.groupName} wants permission to collaborate on your profile. Attribution to your original community stays unchanged.`,
				actorProfileId: profileId,
				targetProfileId: profileId,
				url: '/settings',
			});
		} catch {
			// Notification unique constraint may already exist for this pair/type
		}

		return { request };
	}

	async getPendingAdoptRequests(userId: string) {
		const profile = await this.prisma.profile.findFirst({
			where: { candidateUserId: userId },
			select: { id: true },
		});
		if (!profile) return { items: [] };

		const items = await this.prisma.communityAdoptRequest.findMany({
			where: { profileId: profile.id, status: 'PENDING' },
			include: {
				requestingManager: {
					select: { id: true, groupName: true, slug: true },
				},
			},
			orderBy: { requestedAt: 'desc' },
		});
		return { items };
	}

	async respondToAdopt(userId: string, requestId: string, approve: boolean) {
		const request = await this.prisma.communityAdoptRequest.findUnique({
			where: { id: requestId },
			include: {
				profile: { select: { candidateUserId: true, candidateFullName: true } },
				requestingManager: { select: { userId: true, groupName: true } },
			},
		});
		if (!request) throw new NotFoundException('Adopt request not found');
		if (request.profile.candidateUserId !== userId) {
			throw new ForbiddenException('Only the candidate can respond');
		}
		if (request.status !== 'PENDING') {
			throw new BadRequestException('Request already responded');
		}

		const updated = await this.prisma.communityAdoptRequest.update({
			where: { id: requestId },
			data: {
				status: approve ? 'APPROVED' : 'DENIED',
				respondedAt: new Date(),
			},
		});
		try {
			await this.notificationsService.createInboxNotification({
				userId: request.requestingManager.userId,
				type: NotificationType.INTRO_UPDATE,
				title: approve ? 'Adopt request approved' : 'Adopt request declined',
				message: approve
					? `${request.profile.candidateFullName || 'Candidate'} approved your adopt request.`
					: `${request.profile.candidateFullName || 'Candidate'} declined your adopt request.`,
				actorProfileId: request.profileId,
				targetProfileId: request.profileId,
				url: '/community',
			});
		} catch {
			/* no-op */
		}
		return { request: updated };
	}

	// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Intros (V2/V3) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

	async createIntro(
		userId: string,
		dto: { profileAId: string; profileBId: string; note?: string },
	) {
		const cm = await this.getCommunityManager(userId);
		this.assertOrgAdmin(cm);
		if (dto.profileAId === dto.profileBId) {
			throw new BadRequestException('Pick two different profiles');
		}

		const [a, b] = await Promise.all([
			this.prisma.profile.findUnique({
				where: { id: dto.profileAId },
				select: { id: true, candidateUserId: true, candidateFullName: true },
			}),
			this.prisma.profile.findUnique({
				where: { id: dto.profileBId },
				select: { id: true, candidateUserId: true, candidateFullName: true },
			}),
		]);
		if (!a || !b) throw new NotFoundException('One or both profiles not found');

		for (const p of [a, b]) {
			if (!p.candidateUserId) continue;
			const u = await this.prisma.user.findUnique({
				where: { id: p.candidateUserId },
				select: { referredByManagerId: true },
			});
			await this.assertCanViewReferredUser(cm.id, u?.referredByManagerId);
		}

		const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
		const intro = await this.prisma.communityIntro.create({
			data: {
				requestingManagerId: cm.id,
				profileAId: dto.profileAId,
				profileBId: dto.profileBId,
				note: dto.note?.trim() || null,
				status: 'SHARED',
				responseA: 'PENDING',
				responseB: 'PENDING',
				expiresAt,
				createdByUserId: userId,
			},
			include: {
				profileA: { select: { id: true, candidateFullName: true, candidateGender: true } },
				profileB: { select: { id: true, candidateFullName: true, candidateGender: true } },
			},
		});

		for (const candidateId of [a.candidateUserId, b.candidateUserId]) {
			if (!candidateId) continue;
			try {
				await this.notificationsService.createInboxNotification({
					userId: candidateId,
					type: NotificationType.INTRO_PROPOSAL,
					title: 'Community introduction proposal',
					message: `${cm.groupName} proposed an introduction. Please approve or decline in Settings.`,
					actorProfileId: dto.profileAId,
					targetProfileId: dto.profileBId,
					url: '/settings',
				});
			} catch {
				/* unique constraint */
			}
		}

		await this.writeAudit(cm.id, userId, 'CREATE_INTRO', 'CommunityIntro', intro.id, {
			profileAId: dto.profileAId,
			profileBId: dto.profileBId,
		});

		return { intro };
	}

	async listIntros(userId: string) {
		const cm = await this.getCommunityManager(userId);
		const peerIds = await this.getNetworkManagerIds(cm.id);
		await this.expireStaleIntros(peerIds);

		const intros = await this.prisma.communityIntro.findMany({
			where: { requestingManagerId: { in: peerIds } },
			orderBy: { createdAt: 'desc' },
			take: 80,
			include: {
				requestingManager: { select: { id: true, groupName: true, slug: true } },
				profileA: {
					select: {
						id: true,
						candidateFullName: true,
						candidateGender: true,
						currentCity: true,
					},
				},
				profileB: {
					select: {
						id: true,
						candidateFullName: true,
						candidateGender: true,
						currentCity: true,
					},
				},
			},
		});
		return { items: intros, orgRole: cm.orgRole };
	}

	private async expireStaleIntros(managerIds: string[]) {
		await this.prisma.communityIntro.updateMany({
			where: {
				requestingManagerId: { in: managerIds },
				status: 'SHARED',
				expiresAt: { lt: new Date() },
			},
			data: { status: 'EXPIRED' },
		});
	}

	async getPendingIntrosForCandidate(userId: string) {
		const profile = await this.prisma.profile.findFirst({
			where: { candidateUserId: userId },
			select: { id: true },
		});
		if (!profile) return { items: [] };

		await this.expireStaleIntros(
			(
				await this.prisma.communityIntro.findMany({
					where: {
						OR: [{ profileAId: profile.id }, { profileBId: profile.id }],
						status: 'SHARED',
					},
					select: { requestingManagerId: true },
				})
			).map((i) => i.requestingManagerId),
		);

		const items = await this.prisma.communityIntro.findMany({
			where: {
				status: 'SHARED',
				OR: [
					{ profileAId: profile.id, responseA: 'PENDING' },
					{ profileBId: profile.id, responseB: 'PENDING' },
				],
			},
			include: {
				requestingManager: { select: { id: true, groupName: true, slug: true } },
				profileA: {
					select: { id: true, candidateFullName: true, candidateGender: true, currentCity: true },
				},
				profileB: {
					select: { id: true, candidateFullName: true, candidateGender: true, currentCity: true },
				},
			},
			orderBy: { createdAt: 'desc' },
		});

		return {
			items: items.map((intro) => ({
				...intro,
				mySide: intro.profileAId === profile.id ? 'A' : 'B',
				otherProfile:
					intro.profileAId === profile.id ? intro.profileB : intro.profileA,
			})),
		};
	}

	async respondToIntro(userId: string, introId: string, approve: boolean) {
		const profile = await this.prisma.profile.findFirst({
			where: { candidateUserId: userId },
			select: { id: true, candidateFullName: true },
		});
		if (!profile) throw new ForbiddenException('No candidate profile');

		const intro = await this.prisma.communityIntro.findUnique({
			where: { id: introId },
			include: {
				profileA: { select: { candidateUserId: true, candidateFullName: true } },
				profileB: { select: { candidateUserId: true, candidateFullName: true } },
				requestingManager: { select: { id: true, groupName: true, userId: true } },
			},
		});
		if (!intro) throw new NotFoundException('Intro not found');
		if (intro.status !== 'SHARED') {
			throw new BadRequestException('This introduction is no longer awaiting responses');
		}
		if (intro.expiresAt && intro.expiresAt < new Date()) {
			await this.prisma.communityIntro.update({
				where: { id: introId },
				data: { status: 'EXPIRED' },
			});
			throw new BadRequestException('This introduction has expired');
		}

		const isA = intro.profileAId === profile.id;
		const isB = intro.profileBId === profile.id;
		if (!isA && !isB) throw new ForbiddenException('Not part of this introduction');

		if (isA && intro.responseA !== 'PENDING') {
			throw new BadRequestException('You already responded');
		}
		if (isB && intro.responseB !== 'PENDING') {
			throw new BadRequestException('You already responded');
		}

		const sideValue = approve ? 'APPROVED' : 'DECLINED';
		const data: any = isA
			? { responseA: sideValue, respondedAtA: new Date() }
			: { responseB: sideValue, respondedAtB: new Date() };

		const nextA = isA ? sideValue : intro.responseA;
		const nextB = isB ? sideValue : intro.responseB;

		if (!approve || nextA === 'DECLINED' || nextB === 'DECLINED') {
			data.status = 'DECLINED';
		} else if (nextA === 'APPROVED' && nextB === 'APPROVED') {
			data.status = 'CONNECTED';
		}

		const updated = await this.prisma.communityIntro.update({
			where: { id: introId },
			data,
		});

		await this.writeAudit(
			intro.requestingManagerId,
			userId,
			'RESPOND_INTRO',
			'CommunityIntro',
			introId,
			{ approve, side: isA ? 'A' : 'B', status: updated.status },
		);

		const otherUserId = isA
			? intro.profileB.candidateUserId
			: intro.profileA.candidateUserId;
		if (otherUserId) {
			try {
				await this.notificationsService.createInboxNotification({
					userId: otherUserId,
					type: NotificationType.INTRO_UPDATE,
					title: approve ? 'Intro update' : 'Intro declined',
					message: approve
						? `${profile.candidateFullName} approved the community introduction.`
						: `${profile.candidateFullName} declined the community introduction.`,
					actorProfileId: profile.id,
					targetProfileId: isA ? intro.profileBId : intro.profileAId,
					url: '/notifications',
				});
			} catch {
				/* ignore */
			}
		}
		try {
			await this.notificationsService.createInboxNotification({
				userId: intro.requestingManager.userId,
				type: NotificationType.INTRO_UPDATE,
				title: 'Intro response update',
				message: `${profile.candidateFullName} ${approve ? 'approved' : 'declined'} an intro request.`,
				actorProfileId: profile.id,
				targetProfileId: isA ? intro.profileBId : intro.profileAId,
				url: '/community',
			});
		} catch {
			/* no-op */
		}

		return { intro: updated };
	}

	// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Match / compare (V3) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

	async compareProfiles(userId: string, profileAId: string, profileBId: string) {
		const cm = await this.getCommunityManager(userId);
		if (profileAId === profileBId) {
			throw new BadRequestException('Select two different profiles');
		}

		const load = async (profileId: string) => {
			const profile = await this.prisma.profile.findUnique({
				where: { id: profileId },
				include: { educations: true },
			});
			if (!profile?.candidateUserId) throw new NotFoundException('Profile not found');
			const user = await this.prisma.user.findUnique({
				where: { id: profile.candidateUserId },
				select: {
					crmStatus: true,
					referredByManagerId: true,
					referredByManager: {
						select: { id: true, groupName: true, slug: true },
					},
				},
			});
			await this.assertCanViewReferredUser(cm.id, user?.referredByManagerId);
			return this.summarizeProfileForMatch(profile, user);
		};

		const [a, b] = await Promise.all([load(profileAId), load(profileBId)]);

		const compatibility = computeMatchCompatibility(a, b);
		const sameCommunity = Boolean(a.community && a.community === b.community);
		const oppositeGender =
			a.gender && b.gender ? a.gender !== b.gender : null;
		const bothReady =
			(a.crmStatus === 'READY_TO_MATCH' || (a.completion ?? 0) >= 80) &&
			(b.crmStatus === 'READY_TO_MATCH' || (b.completion ?? 0) >= 80);
		const crossCommunity = Boolean(
			a.originManager?.id && b.originManager?.id
			&& a.originManager.id !== b.originManager.id,
		);

		return {
			a,
			b,
			compatibility,
			signals: {
				sameCommunity,
				oppositeGender,
				bothReady,
				crossCommunity,
				manglikPair: [a.manglik, b.manglik],
				cityPair: [a.currentCity, b.currentCity],
			},
			canCreateIntro: cm.orgRole === 'ADMIN',
		};
	}

	async listSuggestedMatches(userId: string, limit = 24) {
		const cm = await this.getCommunityManager(userId);
		const managerIds = await this.getNetworkManagerIds(cm.id);
		const cap = Math.min(Math.max(limit, 1), 60);

		const users = await this.prisma.user.findMany({
			where: {
				referredByManagerId: { in: managerIds },
				candidateProfile: { isNot: null },
			},
			include: {
				candidateProfile: { include: { educations: true } },
				referredByManager: {
					select: { id: true, groupName: true, slug: true },
				},
			},
			orderBy: { updatedAt: 'desc' },
			take: 300,
		});

		const summaries = users
			.filter((u) => u.candidateProfile)
			.map((u) => ({
				...this.summarizeProfileForMatch(u.candidateProfile!, u),
				userId: u.id,
				isOwnReferral: u.referredByManagerId === cm.id,
			}))
			.filter((p) => (p.completion ?? 0) >= 55 && p.gender);

		const ownCandidates = summaries.filter((p) => p.isOwnReferral);
		const suggestions: Array<{
			candidate: (typeof summaries)[0];
			match: (typeof summaries)[0];
			compatibility: ReturnType<typeof computeMatchCompatibility>;
			crossCommunity: boolean;
		}> = [];

		for (const candidate of ownCandidates.slice(0, 12)) {
			const targetGender = candidate.gender === 'Male' ? 'Female' : 'Male';
			const matches = summaries
				.filter(
					(p) =>
						p.profileId !== candidate.profileId
						&& p.gender === targetGender,
				)
				.map((p) => ({
					match: p,
					compatibility: computeMatchCompatibility(candidate, p),
				}))
				.filter((m) => m.compatibility.score >= 45)
				.sort((x, y) => y.compatibility.score - x.compatibility.score)
				.slice(0, 4);

			for (const { match, compatibility } of matches) {
				suggestions.push({
					candidate,
					match,
					compatibility,
					crossCommunity: Boolean(
						candidate.originManager?.id
						&& match.originManager?.id
						&& candidate.originManager.id !== match.originManager.id,
					),
				});
			}
		}

		suggestions.sort(
			(x, y) => y.compatibility.score - x.compatibility.score,
		);

		const networkMatchCount = new Set(
			suggestions.map((s) => s.match.profileId),
		).size;

		return {
			items: suggestions.slice(0, cap),
			total: suggestions.length,
			networkMatchCount,
			ownCandidateCount: ownCandidates.length,
			orgRole: cm.orgRole,
		};
	}

	async getProfileShareLink(userId: string, profileId: string) {
		const cm = await this.getCommunityManager(userId);
		const profile = await this.prisma.profile.findUnique({
			where: { id: profileId },
			select: { id: true, candidateUserId: true, username: true },
		});
		if (!profile?.candidateUserId) {
			throw new NotFoundException('Profile not found');
		}
		const user = await this.prisma.user.findUnique({
			where: { id: profile.candidateUserId },
			select: { referredByManagerId: true },
		});
		await this.assertCanViewReferredUser(cm.id, user?.referredByManagerId);

		const actor = await this.prisma.user.findUniqueOrThrow({
			where: { id: userId },
			select: { id: true, role: true, email: true },
		});

		try {
			const link = await this.shareProfileService.createShareLink(profileId, {
				userId: actor.id,
				role: actor.role as AuthRole,
			});
			return link;
		} catch {
			if (profile.username) {
				return {
					slug: profile.username,
					code: '',
					path: `/profile/${profile.username}`,
					expiresAt: null,
				};
			}
			return {
				slug: '',
				code: '',
				path: `/community/profile/${profileId}`,
				expiresAt: null,
			};
		}
	}

	async getCommunityProfileSettings(userId: string) {
		const cm = await this.getCommunityManager(userId);
		return {
			groupName: cm.groupName,
			slug: cm.slug,
			description: cm.description,
			logoUrl: cm.logoUrl,
			whatsappGroups: cm.whatsappGroups,
			phone: cm.phone,
			managerName: cm.user?.fullName ?? null,
			orgRole: cm.orgRole,
		};
	}

	async updateCommunityProfileSettings(
		userId: string,
		dto: UpdateCommunityProfileDto,
	) {
		const cm = await this.getCommunityManager(userId);
		if (cm.orgRole !== 'ADMIN') {
			throw new ForbiddenException('Only community admins can update profile');
		}
		const updated = await this.prisma.communityManager.update({
			where: { id: cm.id },
			data: {
				description: dto.description?.trim() ?? cm.description,
				logoUrl: dto.logoUrl?.trim() ?? cm.logoUrl,
				whatsappGroups: dto.whatsappGroups?.trim() ?? cm.whatsappGroups,
			},
		});
		return {
			groupName: updated.groupName,
			slug: updated.slug,
			description: updated.description,
			logoUrl: updated.logoUrl,
			whatsappGroups: updated.whatsappGroups,
			phone: updated.phone,
			managerName: cm.user?.fullName ?? null,
			orgRole: cm.orgRole,
		};
	}

	async listReadyToMatch(userId: string, limit = 40) {
		const cm = await this.getCommunityManager(userId);
		const managerIds = await this.getNetworkManagerIds(cm.id);

		const users = await this.prisma.user.findMany({
			where: {
				referredByManagerId: { in: managerIds },
				OR: [
					{ crmStatus: 'READY_TO_MATCH' },
					{
						candidateProfile: {
							isNot: null,
						},
					},
				],
			},
			include: {
				candidateProfile: { include: { educations: true } },
				referredByManager: {
					select: { id: true, groupName: true, slug: true },
				},
			},
			orderBy: { createdAt: 'desc' },
			take: Math.min(limit * 3, 200),
		});

		const items = users
			.filter((u) => u.candidateProfile)
			.map((u) => {
				const completion = this.calculateProfileCompletion(u.candidateProfile!);
				return {
					...this.summarizeProfileForMatch(u.candidateProfile, u),
					userId: u.id,
					completion,
					isOwnReferral: u.referredByManagerId === cm.id,
				};
			})
			.filter(
				(i) =>
					i.crmStatus === 'READY_TO_MATCH' ||
					(i.completion ?? 0) >= 80,
			)
			.slice(0, limit);

		return { items, orgRole: cm.orgRole };
	}

	// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Pipeline / assign (V3) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

	async getPipeline(userId: string) {
		const cm = await this.getCommunityManager(userId);
		const users = await this.prisma.user.findMany({
			where: { referredByManagerId: cm.id },
			include: {
				candidateProfile: {
					select: {
						id: true,
						candidateFullName: true,
						candidateGender: true,
						currentCity: true,
						educations: true,
						candidateEmail: true,
						candidatePhone: true,
						maritalStatus: true,
						community: true,
						occupation: true,
						height: true,
						diet: true,
						about: true,
						candidateDateOfBirth: true,
						gotra: true,
						motherTongue: true,
						manglik: true,
						annualIncome: true,
						currentState: true,
						birthPlace: true,
						birthTime: true,
						rashi: true,
						nakshatra: true,
					},
				},
			},
			orderBy: { updatedAt: 'desc' },
			take: 500,
		});

		const assignments = await this.prisma.communityReferralAssignment.findMany({
			where: { communityManagerId: cm.id },
			include: {
				assignee: { select: { id: true, fullName: true, email: true } },
			},
		});
		const assignMap = new Map(assignments.map((a) => [a.referredUserId, a]));

		const columns: Record<string, any[]> = {
			NEW: [],
			CONTACTED: [],
			PROFILE_IN_PROGRESS: [],
			READY_TO_MATCH: [],
			ON_HOLD: [],
			CLOSED: [],
		};

		const now = Date.now();
		for (const u of users) {
			const status = (u.crmStatus as string) || 'NEW';
			const assignment = assignMap.get(u.id) || null;
			const completion = u.candidateProfile
				? this.calculateProfileCompletion(u.candidateProfile as any)
				: 0;
			const card = {
				userId: u.id,
				profileId: u.candidateProfile?.id ?? null,
				fullName: u.fullName || u.candidateProfile?.candidateFullName,
				gender: u.candidateProfile?.candidateGender || u.gender,
				city: u.candidateProfile?.currentCity,
				crmStatus: status,
				completion,
				createdAt: u.createdAt,
				assignment: assignment
					? {
							id: assignment.id,
							assigneeUserId: assignment.assigneeUserId,
							assigneeName: assignment.assignee.fullName,
							dueAt: assignment.dueAt,
							overdue: assignment.dueAt
								? assignment.dueAt.getTime() < now
								: false,
							note: assignment.note,
						}
					: null,
			};
			if (!columns[status]) columns[status] = [];
			columns[status].push(card);
		}

		return { columns, orgRole: cm.orgRole };
	}

	async assignReferral(
		userId: string,
		dto: {
			referredUserId: string;
			assigneeUserId: string;
			dueAt?: string;
			note?: string;
		},
	) {
		const cm = await this.getCommunityManager(userId);
		const referred = await this.prisma.user.findUnique({
			where: { id: dto.referredUserId },
			select: { referredByManagerId: true },
		});
		if (!referred || referred.referredByManagerId !== cm.id) {
			throw new ForbiddenException('Can only assign your own community referrals');
		}

		const assigneeOk =
			dto.assigneeUserId === cm.userId ||
			Boolean(
				await this.prisma.communityOrgMember.findFirst({
					where: {
						communityManagerId: cm.id,
						userId: dto.assigneeUserId,
						isActive: true,
					},
				}),
			);
		if (!assigneeOk) {
			throw new BadRequestException('Assignee must be a member of your community org');
		}

		const dueAt = dto.dueAt ? new Date(dto.dueAt) : null;
		if (dueAt && Number.isNaN(dueAt.getTime())) {
			throw new BadRequestException('Invalid due date');
		}

		const assignment = await this.prisma.communityReferralAssignment.upsert({
			where: {
				communityManagerId_referredUserId: {
					communityManagerId: cm.id,
					referredUserId: dto.referredUserId,
				},
			},
			update: {
				assigneeUserId: dto.assigneeUserId,
				dueAt,
				note: dto.note?.trim() || null,
			},
			create: {
				communityManagerId: cm.id,
				referredUserId: dto.referredUserId,
				assigneeUserId: dto.assigneeUserId,
				dueAt,
				note: dto.note?.trim() || null,
			},
			include: {
				assignee: { select: { id: true, fullName: true, email: true } },
			},
		});

		await this.writeAudit(cm.id, userId, 'ASSIGN_REFERRAL', 'User', dto.referredUserId, {
			assigneeUserId: dto.assigneeUserId,
			dueAt: dueAt?.toISOString(),
		});

		return { assignment };
	}

	async listAuditLogs(userId: string, limit = 50) {
		const cm = await this.getCommunityManager(userId);
		this.assertOrgAdmin(cm);
		const items = await this.prisma.communityCrmAuditLog.findMany({
			where: { communityManagerId: cm.id },
			orderBy: { createdAt: 'desc' },
			take: Math.min(limit, 100),
			include: {
				actor: { select: { id: true, fullName: true, email: true } },
			},
		});
		return { items };
	}

	async escalateReferral(userId: string, profileId: string, dto: EscalateReferralDto) {
		const cm = await this.getCommunityManager(userId);
		const profile = await this.prisma.profile.findUnique({
			where: { id: profileId },
			select: { id: true, candidateUserId: true, candidateFullName: true },
		});
		if (!profile?.candidateUserId) {
			throw new NotFoundException('Profile not found');
		}
		const target = await this.prisma.user.findUnique({
			where: { id: profile.candidateUserId },
			select: { referredByManagerId: true },
		});
		await this.assertCanViewReferredUser(cm.id, target?.referredByManagerId);

		const admins = await this.prisma.user.findMany({
			where: { role: { in: [Role.ADMIN, Role.STAFF] }, isActive: true, isBanned: false },
			select: { id: true },
			take: 25,
		});
		const reasonCategory = dto.reasonCategory?.trim() || 'GENERAL';
		const severity = dto.severity?.trim() || 'MEDIUM';
		const note = dto.note?.trim() || '';

		await this.writeAudit(cm.id, userId, 'ESCALATE_REFERRAL', 'Profile', profileId, {
			reasonCategory,
			severity,
			note: note || null,
		});

		await Promise.all(
			admins.map(async (admin) => {
				try {
					await this.notificationsService.createInboxNotification({
						userId: admin.id,
						type: NotificationType.INTRO_UPDATE,
						title: 'Community escalation',
						message: `${cm.groupName} escalated ${profile.candidateFullName || 'a referral'} (${severity}). ${note || 'No additional notes.'}`,
						targetProfileId: profileId,
						url: '/admin/moderation',
					});
				} catch {
					/* ignore duplicates */
				}
			}),
		);

		return { success: true };
	}

	// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Referral Link â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

	async getReferralLink(userId: string) {
		const cm = await this.getCommunityManager(userId);
		return {
			slug: cm.slug,
			groupName: cm.groupName,
		};
	}

	async validateReferralSlug(slug: string) {
		const cm = await this.prisma.communityManager.findUnique({
			where: { slug },
			include: { user: { select: { fullName: true } } },
		});

		if (!cm || !cm.isActive) {
			throw new NotFoundException('Invalid referral link');
		}

		await this.referralAttribution.logSlugValidated(slug, cm.id);

		return {
			valid: true,
			groupName: cm.groupName,
			managerName: cm.user.fullName,
		};
	}

	async referralSignup(
		slug: string,
		dto: ReferralSignupDto,
		meta: SessionRequestMeta = {},
	) {
		const cm = await this.prisma.communityManager.findUnique({
			where: { slug },
		});

		if (!cm || !cm.isActive) {
			throw new NotFoundException('Invalid referral link');
		}

		const passwordHash = await bcrypt.hash(dto.password, 10);
		const dob = this.parseOptionalDate(dto.dob);
		const profileFor = dto.profileFor
			? PROFILE_FOR_MAP[dto.profileFor] || ProfileFor.SELF
			: ProfileFor.SELF;

		const isSelfFlow = !dto.profileFor || dto.profileFor === 'Self';

		if (isSelfFlow) {
			return this.referralSignupSelf(cm, dto, passwordHash, dob, profileFor, meta);
		}

		return this.referralSignupCreator(cm, dto, passwordHash, dob, profileFor, meta);
	}

	private async referralSignupSelf(
		cm: { id: string },
		dto: ReferralSignupDto,
		passwordHash: string,
		dob: Date | null,
		profileFor: ProfileFor,
		meta: SessionRequestMeta = {},
	) {
		const email = dto.email ? this.normalizeEmail(dto.email) : null;
		const phone = dto.phone ? this.normalizePhone(dto.phone) : null;
		const phoneCountryCode = phone ? this.normalizeCountryCode(dto.phoneCountryCode) : null;

		if (!email || !phone) {
			throw new BadRequestException('Email and WhatsApp number are required');
		}

		await this.authService.assertSignupPhoneProof({
			phone,
			phoneCountryCode: phoneCountryCode || '91',
			phoneProof: dto.phoneProof,
		});

		const existing = await this.prisma.user.findFirst({
			where: {
				OR: [
					{ email },
					{ phone },
				],
			},
			include: {
				referredByManager: { select: { groupName: true } },
			},
		});
		if (existing) {
			throw new BadRequestException(
				this.formatAlreadySignedUpMessage(existing.referredByManager?.groupName),
			);
		}

		const result = await this.prisma.$transaction(async (tx) => {
			const candidateName = resolvePersonNameParts({
				firstName: dto.firstName,
				lastName: dto.lastName,
				fullName: dto.name,
				label: 'Candidate',
			});

			const user = await tx.user.create({
				data: {
					role: Role.CANDIDATE,
					firstName: candidateName.firstName,
					lastName: candidateName.lastName,
					fullName: candidateName.fullName,
					gender: dto.gender,
					dateOfBirth: dob,
					email,
					phone,
					phoneCountryCode,
					emailVerified: false,
					phoneVerified: true,
					passwordHash,
					contactVerificationDeadline: new Date(Date.now() + 48 * 60 * 60 * 1000),
					referredByManagerId: cm.id,
					crmStatus: CrmReferralStatus.NEW,
				},
			});

			const profile = await tx.profile.create({
				data: {
					createdByUserId: user.id,
					candidateUserId: user.id,
					profileFor,
					candidateFirstName: candidateName.firstName,
					candidateLastName: candidateName.lastName,
					candidateFullName: candidateName.fullName,
					candidateEmail: email,
					candidatePhone: phone,
					candidatePhoneCountryCode: phoneCountryCode,
					candidateEmailVerified: false,
					candidatePhoneVerified: true,
					candidateGender: dto.gender,
					candidateDateOfBirth: dob,
					isClaimed: true,
					maritalStatus: dto.maritalStatus,
					community: dto.community,
					gotra: dto.gotra,
					currentCity: dto.currentCity,
					currentCityOther: dto.currentCityOther,
					currentState: dto.currentState,
					currentStateOther: dto.currentStateOther,
					currentCountry: dto.currentCountry,
					currentCountryOther: dto.currentCountryOther,
					height: dto.height,
					occupation: dto.occupation,
					employmentStatus: dto.employmentStatus,
					diet: dto.diet,
					annualIncome: dto.annualIncome,
					motherTongue: dto.motherTongue,
					manglik: dto.manglik,
					bloodGroup: dto.bloodGroup,
					about: dto.about,
				},
			});

			if (dto.educationLevel) {
				await tx.profileEducation.create({
					data: {
						profileId: profile.id,
						level: dto.educationLevel,
						sortOrder: 0,
					},
				});
			}

			return { user, profile };
		});

		return {
			user: this.safeUser(result.user),
			profileId: result.profile.id,
			...(await this.issueTokens(result.user, meta)),
		};
	}

	private async referralSignupCreator(
		cm: { id: string },
		dto: ReferralSignupDto,
		passwordHash: string,
		dob: Date | null,
		profileFor: ProfileFor,
		meta: SessionRequestMeta = {},
	) {
		const hasCreatorName = Boolean(
			(dto.creatorFirstName?.trim() && dto.creatorLastName?.trim())
			|| dto.creatorName?.trim(),
		);
		if (!hasCreatorName || !dto.creatorPhone || !dto.creatorEmail) {
			throw new BadRequestException(
				'Creator name, phone, and email are required for non-Self profiles',
			);
		}

		const creatorName = resolvePersonNameParts({
			firstName: dto.creatorFirstName,
			lastName: dto.creatorLastName,
			fullName: dto.creatorName,
			label: 'Creator',
		});
		const candidateName = resolvePersonNameParts({
			firstName: dto.firstName,
			lastName: dto.lastName,
			fullName: dto.name,
			label: 'Candidate',
		});

		const creatorEmail = this.normalizeEmail(dto.creatorEmail);
		const creatorPhone = this.normalizePhone(dto.creatorPhone);
		const creatorPhoneCountryCode = this.normalizeCountryCode(dto.creatorPhoneCountryCode);
		const candidateEmail = dto.email ? this.normalizeEmail(dto.email) : null;
		const candidatePhone = dto.phone ? this.normalizePhone(dto.phone) : null;
		const candidatePhoneCountryCode = candidatePhone
			? this.normalizeCountryCode(dto.phoneCountryCode)
			: null;

		await this.authService.assertSignupPhoneProof({
			phone: creatorPhone,
			phoneCountryCode: creatorPhoneCountryCode,
			phoneProof: dto.creatorPhoneProof || dto.phoneProof,
		});

		const existing = await this.prisma.user.findFirst({
			where: {
				OR: [
					{ email: creatorEmail },
					{ phone: creatorPhone },
					...(candidateEmail ? [{ email: candidateEmail }] : []),
					...(candidatePhone ? [{ phone: candidatePhone }] : []),
				],
			},
			include: {
				referredByManager: { select: { groupName: true } },
			},
		});
		if (existing) {
			throw new BadRequestException(
				this.formatAlreadySignedUpMessage(existing.referredByManager?.groupName),
			);
		}

		const result = await this.prisma.$transaction(async (tx) => {
			const creator = await tx.user.create({
				data: {
					role: Role.CREATOR,
					firstName: creatorName.firstName,
					lastName: creatorName.lastName,
					fullName: creatorName.fullName,
					gender: dto.creatorGender || null,
					email: creatorEmail,
					phone: creatorPhone,
					phoneCountryCode: creatorPhoneCountryCode,
					emailVerified: false,
					phoneVerified: true,
					passwordHash,
					contactVerificationDeadline: new Date(Date.now() + 48 * 60 * 60 * 1000),
					referredByManagerId: cm.id,
				},
			});

			const profile = await tx.profile.create({
				data: {
					createdByUserId: creator.id,
					profileFor,
					profileForOther: dto.profileForOther,
					creatorRelation: dto.creatorRelation,
					candidateFirstName: candidateName.firstName,
					candidateLastName: candidateName.lastName,
					candidateFullName: candidateName.fullName,
					candidateEmail: candidateEmail,
					candidatePhone: candidatePhone,
					candidatePhoneCountryCode,
					candidateGender: dto.gender,
					candidateDateOfBirth: dob,
					isClaimed: false,
					maritalStatus: dto.maritalStatus,
					community: dto.community,
					gotra: dto.gotra,
					currentCity: dto.currentCity,
					currentCityOther: dto.currentCityOther,
					currentState: dto.currentState,
					currentStateOther: dto.currentStateOther,
					currentCountry: dto.currentCountry,
					currentCountryOther: dto.currentCountryOther,
					height: dto.height,
					occupation: dto.occupation,
					employmentStatus: dto.employmentStatus,
					diet: dto.diet,
					annualIncome: dto.annualIncome,
					motherTongue: dto.motherTongue,
					manglik: dto.manglik,
					bloodGroup: dto.bloodGroup,
					about: dto.about,
				},
			});

			if (dto.educationLevel) {
				await tx.profileEducation.create({
					data: {
						profileId: profile.id,
						level: dto.educationLevel,
						sortOrder: 0,
					},
				});
			}

			return { creator, profile };
		});

		return {
			user: this.safeUser(result.creator),
			profileId: result.profile.id,
			...(await this.issueTokens(result.creator, meta)),
		};
	}

	// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Edit Permission â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

	async requestEditPermission(userId: string, profileId: string) {
		const cm = await this.getCommunityManager(userId);

		const profile = await this.prisma.profile.findUnique({
			where: { id: profileId },
			select: { candidateUserId: true },
		});

		if (!profile || !profile.candidateUserId) {
			throw new NotFoundException('Profile not found');
		}

		const targetUser = await this.prisma.user.findUnique({
			where: { id: profile.candidateUserId },
			select: { id: true, referredByManagerId: true },
		});

		if (targetUser?.referredByManagerId !== cm.id) {
			throw new ForbiddenException(
				'You can only request edit permission for profiles you referred',
			);
		}

		const existing = await this.prisma.profileEditPermission.findUnique({
			where: {
				managerId_profileId: { managerId: cm.id, profileId },
			},
		});

		if (existing) {
			if (existing.status === 'PENDING') {
				throw new BadRequestException('An edit permission request is already pending');
			}
			if (
				existing.status === 'APPROVED' &&
				existing.expiresAt &&
				existing.expiresAt > new Date()
			) {
				throw new BadRequestException('You already have active edit permission');
			}
			await this.prisma.profileEditPermission.update({
				where: { id: existing.id },
				data: {
					status: 'PENDING',
					requestedAt: new Date(),
					respondedAt: null,
					expiresAt: null,
				},
			});
		} else {
			await this.prisma.profileEditPermission.create({
				data: {
					managerId: cm.id,
					profileId,
					status: 'PENDING',
				},
			});
		}

		await this.notificationsService.createInboxNotification({
			userId: profile.candidateUserId,
			type: NotificationType.EDIT_PERMISSION_REQUEST,
			title: 'Edit permission request',
			message: `${cm.groupName} community manager wants to edit your profile.`,
			actorProfileId: null,
			targetProfileId: profileId,
			url: '/settings',
		});

		return { success: true, message: 'Edit permission request sent' };
	}

	async respondToEditPermission(
		userId: string,
		permissionId: string,
		approve: boolean,
	) {
		const permission = await this.prisma.profileEditPermission.findUnique({
			where: { id: permissionId },
			include: {
				profile: { select: { candidateUserId: true, candidateFullName: true } },
				manager: { select: { userId: true, groupName: true } },
			},
		});

		if (!permission) {
			throw new NotFoundException('Permission request not found');
		}

		if (permission.profile.candidateUserId !== userId) {
			throw new ForbiddenException(
				'You can only respond to permissions for your own profile',
			);
		}

		if (permission.status !== 'PENDING') {
			throw new BadRequestException('This permission request has already been responded to');
		}

		await this.prisma.profileEditPermission.update({
			where: { id: permissionId },
			data: {
				status: approve ? 'APPROVED' : 'DENIED',
				respondedAt: new Date(),
				...(approve ? { expiresAt: new Date(Date.now() + 72 * 60 * 60 * 1000) } : {}),
			},
		});
		try {
			await this.notificationsService.createInboxNotification({
				userId: permission.manager.userId,
				type: NotificationType.INTRO_UPDATE,
				title: approve ? 'Edit permission approved' : 'Edit permission denied',
				message: `${permission.profile.candidateFullName || 'Candidate'} ${approve ? 'approved' : 'denied'} your edit permission request.`,
				targetProfileId: permission.profileId,
				url: '/community',
			});
		} catch {
			/* no-op */
		}

		return {
			success: true,
			message: approve ? 'Edit permission approved (72 hours)' : 'Edit permission denied',
		};
	}

	async getPendingEditPermissions(userId: string) {
		const permissions = await this.prisma.profileEditPermission.findMany({
			where: {
				profile: { candidateUserId: userId },
				status: 'PENDING',
			},
			include: {
				manager: {
					include: {
						user: { select: { fullName: true } },
					},
				},
				profile: {
					select: { id: true, candidateFullName: true },
				},
			},
			orderBy: { requestedAt: 'desc' },
		});

		return permissions.map((p) => ({
			id: p.id,
			managerId: p.managerId,
			managerName: p.manager.user.fullName,
			groupName: p.manager.groupName,
			profileId: p.profileId,
			profileName: p.profile.candidateFullName,
			requestedAt: p.requestedAt,
		}));
	}

	// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ Profile Editing (with permission) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

	async updateProfileStep(
		userId: string,
		profileId: string,
		step: number,
		data: any,
	) {
		const cm = await this.getCommunityManager(userId);

		const permission = await this.prisma.profileEditPermission.findUnique({
			where: {
				managerId_profileId: { managerId: cm.id, profileId },
			},
		});

		if (!permission || permission.status !== 'APPROVED') {
			throw new ForbiddenException('You do not have edit permission for this profile');
		}

		if (permission.expiresAt && permission.expiresAt < new Date()) {
			throw new ForbiddenException('Your edit permission has expired');
		}

		const profile = await this.prisma.profile.findUnique({
			where: { id: profileId },
		});
		if (!profile) {
			throw new NotFoundException('Profile not found');
		}

		switch (step) {
			case 1:
				return this.updateStep1(profileId, data);
			case 2:
				return this.updateStep2(profileId, data);
			case 3:
				return this.updateStep3(profileId, data);
			case 4:
				return this.updateStep4(profileId, data);
			case 5:
				return this.updateStep5(profileId, data);
			default:
				throw new BadRequestException('Invalid step number (1-5)');
		}
	}

	private async updateStep1(profileId: string, data: any) {
		const existing = await this.prisma.profile.findUnique({ where: { id: profileId } });
		if (!existing) {
			throw new NotFoundException('Profile not found');
		}

		const profileData: Record<string, any> = {};

		if (data.profileFor) {
			profileData.profileFor = PROFILE_FOR_MAP[data.profileFor];
			if (!profileData.profileFor) {
				throw new BadRequestException('Invalid profileFor value');
			}
			const selfOwned =
				Boolean(existing.candidateUserId)
				&& existing.createdByUserId === existing.candidateUserId;
			if (selfOwned && profileData.profileFor !== ProfileFor.SELF) {
				throw new BadRequestException(
					'Self-managed profiles must keep profileFor as Self',
				);
			}
		}
		if (data.profileForOther !== undefined) profileData.profileForOther = data.profileForOther || null;
		if (data.creatorRelation !== undefined) profileData.creatorRelation = data.creatorRelation || null;
		if (data.candidateFullName !== undefined) profileData.candidateFullName = data.candidateFullName;
		if (data.candidateEmail !== undefined) {
			profileData.candidateEmail = data.candidateEmail
				? data.candidateEmail.trim().toLowerCase()
				: null;
		}
		if (data.candidatePhone !== undefined) {
			profileData.candidatePhone = data.candidatePhone
				? data.candidatePhone.replace(/\D/g, '')
				: null;
		}
		if (data.candidateGender !== undefined) profileData.candidateGender = data.candidateGender || null;
		if (data.candidateDateOfBirth !== undefined) {
			profileData.candidateDateOfBirth = data.candidateDateOfBirth
				? this.parseOptionalDate(data.candidateDateOfBirth)
				: null;
		}

		return this.prisma.profile.update({
			where: { id: profileId },
			data: profileData,
		});
	}

	private async updateStep2(profileId: string, data: any) {
		return this.prisma.profile.update({
			where: { id: profileId },
			data: {
				community: data.community ?? undefined,
				maritalStatus: data.maritalStatus ?? undefined,
				gotra: data.gotra ?? undefined,
				gotraOther: data.gotraOther ?? undefined,
				kuldevi: data.kuldevi ?? undefined,
				motherTongue: data.motherTongue ?? undefined,
				motherTongueOther: data.motherTongueOther ?? undefined,
				religiousPractice: data.religiousPractice ?? undefined,
				currentCity: data.currentCity ?? undefined,
				currentCityOther: data.currentCityOther ?? undefined,
				currentState: data.currentState ?? undefined,
				currentStateOther: data.currentStateOther ?? undefined,
				currentCountry: data.currentCountry ?? undefined,
				currentCountryOther: data.currentCountryOther ?? undefined,
				about: data.about ?? undefined,
				expectations: data.expectations ?? undefined,
				expectationsOther: data.expectationsOther ?? undefined,
				birthName: data.birthName ?? undefined,
				birthPlace: data.birthPlace ?? undefined,
				birthTime: data.birthTime ?? undefined,
				manglik: data.manglik ?? undefined,
				kundaliAvailable: data.kundaliAvailable ?? undefined,
				rashi: data.rashi ?? undefined,
				nakshatra: data.nakshatra ?? undefined,
			},
		});
	}

	private async updateStep3(profileId: string, data: any) {
		return this.prisma.$transaction(async (tx) => {
			await tx.profile.update({
				where: { id: profileId },
				data: {
					height: data.height ?? undefined,
					bloodGroup: data.bloodGroup ?? undefined,
					disability: data.disability ?? undefined,
					disabilityOther: data.disabilityOther ?? undefined,
					diet: data.diet ?? undefined,
					exercise: data.exercise ?? undefined,
					smoking: data.smoking ?? undefined,
					drinking: data.drinking ?? undefined,
					hobbies: data.hobbies ?? undefined,
					favCuisine: data.favCuisine ?? undefined,
					favCuisineOther: data.favCuisineOther ?? undefined,
					favMusic: data.favMusic ?? undefined,
					favMusicOther: data.favMusicOther ?? undefined,
					favSports: data.favSports ?? undefined,
					favSportsOther: data.favSportsOther ?? undefined,
					languagesKnown: data.languagesKnown ?? undefined,
					languagesKnownOther: data.languagesKnownOther ?? undefined,
					favMovies: data.favMovies ?? undefined,
					favMoviesOther: data.favMoviesOther ?? undefined,
					favTravel: data.favTravel ?? undefined,
					favTravelOther: data.favTravelOther ?? undefined,
				},
			});

			if (data.photos !== undefined) {
				await tx.profilePhoto.deleteMany({ where: { profileId } });
				if (data.photos.length > 0) {
					await tx.profilePhoto.createMany({
						data: data.photos
							.filter((photo: any) => photo.url || photo.storageKey)
							.map((photo: any, index: number) => ({
								profileId,
								storageKey: photo.storageKey,
								url: photo.url,
								caption: photo.caption,
								sortOrder: photo.sortOrder ?? index,
								isPrimary: photo.isPrimary ?? index === 0,
							})),
					});
				}
			}

			return tx.profile.findUnique({
				where: { id: profileId },
				include: this.profileInclude,
			});
		});
	}

	private async updateStep4(profileId: string, data: any) {
		return this.prisma.$transaction(async (tx) => {
			await tx.profile.update({
				where: { id: profileId },
				data: {
					employmentStatus: data.employmentStatus ?? undefined,
					workType: data.workType ?? undefined,
					leaveDays: data.leaveDays ?? undefined,
					leaveDaysCustom: data.leaveDaysCustom ?? undefined,
					occupation: data.occupation ?? undefined,
					annualIncome: data.annualIncome ?? undefined,
					annualIncomeCurrency: data.annualIncomeCurrency ?? undefined,
					workCity: data.workCity ?? undefined,
					workCityOther: data.workCityOther ?? undefined,
					workState: data.workState ?? undefined,
					workStateOther: data.workStateOther ?? undefined,
					workCountry: data.workCountry ?? undefined,
					workCountryOther: data.workCountryOther ?? undefined,
					studentCourse: data.studentCourse ?? undefined,
					expectedYear: data.expectedYear ?? undefined,
					notWorkingReason: data.notWorkingReason ?? undefined,
				},
			});

			if (data.educations !== undefined) {
				await tx.profileEducation.deleteMany({ where: { profileId } });
				if (data.educations.length > 0) {
					await tx.profileEducation.createMany({
						data: data.educations.map((e: any, i: number) => ({
							profileId,
							level: e.level,
							levelOther: e.levelOther,
							degreeType: e.degreeType,
							degreeTypeOther: e.degreeTypeOther,
							fieldOfStudy: e.fieldOfStudy,
							collegeName: e.collegeName,
							universityName: e.universityName,
							collegeDomain: e.collegeDomain,
							collegeLogoUrl: e.collegeLogoUrl,
							collegeCity: e.collegeCity,
							collegeCityOther: e.collegeCityOther,
							collegeState: e.collegeState,
							collegeStateOther: e.collegeStateOther,
							collegeCountry: e.collegeCountry,
							collegeCountryOther: e.collegeCountryOther,
							cgpa: e.cgpa,
							sortOrder: e.sortOrder ?? i,
						})),
					});
				}
			}

			if (data.employments !== undefined) {
				await tx.profileEmployment.deleteMany({ where: { profileId } });
				if (data.employments.length > 0) {
					await tx.profileEmployment.createMany({
						data: data.employments.map((e: any, i: number) => ({
							profileId,
							designation: e.designation,
							employerType: e.employerType,
							companyName: e.companyName,
							companyAddress: e.companyAddress,
							annualIncome: e.annualIncome,
							annualIncomeCurrency: e.annualIncomeCurrency,
							workCity: e.workCity,
							workCityOther: e.workCityOther,
							workState: e.workState,
							workStateOther: e.workStateOther,
							workCountry: e.workCountry,
							workCountryOther: e.workCountryOther,
							isCurrent: e.isCurrent ?? false,
							sortOrder: e.sortOrder ?? i,
						})),
					});
				}
			}

			if (data.businesses !== undefined) {
				await tx.profileBusiness.deleteMany({ where: { profileId } });
				if (data.businesses.length > 0) {
					await tx.profileBusiness.createMany({
						data: data.businesses.map((b: any, i: number) => ({
							profileId,
							businessName: b.businessName,
							businessAddress: b.businessAddress,
							businessType: b.businessType,
							businessTypeOther: b.businessType === 'Other' ? b.businessTypeOther : null,
							businessNature: b.businessNature,
							annualTurnover: b.annualTurnover,
							annualTurnoverCurrency: b.annualTurnoverCurrency,
							employeeCount: b.employeeCount,
							isCurrent: b.isCurrent ?? false,
							sortOrder: b.sortOrder ?? i,
						})),
					});
				}
			}

			if (data.incomeSources !== undefined) {
				await tx.profileIncomeSource.deleteMany({ where: { profileId } });
				if (data.incomeSources.length > 0) {
					await tx.profileIncomeSource.createMany({
						data: data.incomeSources.map((s: any, i: number) => ({
							profileId,
							source: s.source,
							sourceOther: s.sourceOther,
							amount: s.amount,
							amountCurrency: s.amountCurrency,
							sortOrder: s.sortOrder ?? i,
						})),
					});
				}
			}

			return tx.profile.findUnique({
				where: { id: profileId },
				include: {
					educations: true,
					employments: true,
					businesses: true,
					incomeSources: true,
				},
			});
		});
	}

	private async updateStep5(profileId: string, data: any) {
		return this.prisma.$transaction(async (tx) => {
			await tx.profile.update({
				where: { id: profileId },
				data: {
					familyType: data.familyType ?? undefined,
					livesWithParents: data.livesWithParents === undefined
						? undefined
						: data.livesWithParents,
					fatherName: data.fatherName ?? undefined,
					fatherOccupation: data.fatherOccupation ?? undefined,
					fatherMobile: data.fatherMobile ?? undefined,
					fatherCity: data.fatherCity ?? undefined,
					fatherIsDeceased: data.fatherIsDeceased ?? undefined,
					motherName: data.motherName ?? undefined,
					motherOccupation: data.motherOccupation ?? undefined,
					motherMobile: data.motherMobile ?? undefined,
					motherCity: data.motherCity ?? undefined,
					motherIsDeceased: data.motherIsDeceased ?? undefined,
					paternalGrandName: data.paternalGrandName ?? undefined,
					paternalGrandOccupation: data.paternalGrandOccupation === '' || data.paternalGrandOccupation == null
						? null
						: data.paternalGrandOccupation,
					paternalGrandMobile: data.paternalGrandMobile ?? undefined,
					paternalGrandCity: data.paternalGrandCity ?? undefined,
					paternalGrandIsDeceased: data.paternalGrandIsDeceased ?? undefined,
					paternalGrandmotherName: data.paternalGrandmotherName ?? undefined,
					paternalGrandmotherOccupation: data.paternalGrandmotherOccupation === '' || data.paternalGrandmotherOccupation == null
						? null
						: data.paternalGrandmotherOccupation,
					paternalGrandmotherMobile: data.paternalGrandmotherMobile ?? undefined,
					paternalGrandmotherCity: data.paternalGrandmotherCity ?? undefined,
					paternalGrandmotherIsDeceased: data.paternalGrandmotherIsDeceased ?? undefined,
					maternalGrandName: data.maternalGrandName ?? undefined,
					maternalGrandOccupation: data.maternalGrandOccupation === '' || data.maternalGrandOccupation == null
						? null
						: data.maternalGrandOccupation,
					maternalGrandMobile: data.maternalGrandMobile ?? undefined,
					maternalGrandCity: data.maternalGrandCity ?? undefined,
					maternalGrandIsDeceased: data.maternalGrandIsDeceased ?? undefined,
					maternalGrandmotherName: data.maternalGrandmotherName ?? undefined,
					maternalGrandmotherOccupation: data.maternalGrandmotherOccupation === '' || data.maternalGrandmotherOccupation == null
						? null
						: data.maternalGrandmotherOccupation,
					maternalGrandmotherMobile: data.maternalGrandmotherMobile ?? undefined,
					maternalGrandmotherCity: data.maternalGrandmotherCity ?? undefined,
					maternalGrandmotherIsDeceased: data.maternalGrandmotherIsDeceased ?? undefined,
				},
			});

			if (data.siblings !== undefined) {
				await tx.profileSibling.deleteMany({ where: { profileId } });
				if (data.siblings.length > 0) {
					await tx.profileSibling.createMany({
						data: data.siblings.map((s: any, i: number) => ({
							profileId,
							type: (s.type as SiblingType) ?? SiblingType.BROTHER,
							name: s.name,
							occupation: s.occupation,
							city: s.city,
							education: s.education,
							mobile: s.mobile,
							isDeceased: s.isDeceased ?? false,
							isMarried: s.isMarried ?? false,
							spouseName: s.spouseName,
							spouseOccupation: s.spouseOccupation,
							spouseCity: s.spouseCity,
							spouseEducation: s.spouseEducation,
							spouseMobile: s.spouseMobile,
							spouseIsDeceased: s.spouseIsDeceased ?? false,
							filName: s.filName,
							filOccupation: s.filOccupation,
							filCity: s.filCity,
							filMobile: s.filMobile,
							filIsDeceased: s.filIsDeceased ?? false,
							sortOrder: s.sortOrder ?? i,
						})),
					});
				}
			}

			if (data.relatives !== undefined) {
				await tx.profileRelative.deleteMany({ where: { profileId } });
				if (data.relatives.length > 0) {
					await tx.profileRelative.createMany({
						data: data.relatives.map((r: any, i: number) => ({
							profileId,
							category: (r.category as RelativeCategory) ?? RelativeCategory.CUSTOM,
							customRelation: r.customRelation,
							name: r.name,
							occupation: r.occupation,
							city: r.city,
							mobile: r.mobile,
							isDeceased: r.isDeceased ?? false,
							sortOrder: r.sortOrder ?? i,
						})),
					});
				}
			}

			if (data.addresses !== undefined) {
				await tx.profileAddress.deleteMany({ where: { profileId } });
				if (data.addresses.length > 0) {
					await tx.profileAddress.createMany({
						data: data.addresses.map((a: any, i: number) => ({
							profileId,
							label: a.label,
							line1: a.line1,
							city: a.city,
							state: a.state,
							pincode: a.pincode,
							sortOrder: a.sortOrder ?? i,
						})),
					});
				}
			}

			return tx.profile.findUnique({
				where: { id: profileId },
				include: {
					siblings: true,
					relatives: true,
					addresses: true,
				},
			});
		});
	}
}

