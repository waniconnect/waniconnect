import {
	BadRequestException,
	ForbiddenException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { InviteDirection, ProfileFor, RelativeCategory, Role, SiblingType } from '../prisma/client';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { CompaniesService } from '../companies/companies.service';
import { PrismaService } from '../prisma/prisma.service';
import { Step1Dto } from './dto/step1.dto';
import { Step2Dto } from './dto/step2.dto';
import { Step3Dto } from './dto/step3.dto';
import { Step4Dto } from './dto/step4.dto';
import { Step5Dto } from './dto/step5.dto';
import { VerificationService } from '../verification/verification.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
	estimateProfileCompletionScore,
	resolveIsFullyVerified,
} from './profile-verified.util';
import { areParentsCompleteForFamily } from './profile-family-complete.util';
import { filterPhotosForViewer } from '../common/photo-visibility.util';
import { UploadService } from '../upload/upload.service';
import { AboutMeAiService } from './about-me-ai.service';
import {
	AssistProfileFacts,
	ProfileAssistAiService,
} from './profile-assist-ai.service';

const PROFILE_FOR_MAP: Record<string, ProfileFor> = {
	Self: ProfileFor.SELF,
	Son: ProfileFor.SON,
	Daughter: ProfileFor.DAUGHTER,
	Brother: ProfileFor.BROTHER,
	Sister: ProfileFor.SISTER,
	Other: ProfileFor.OTHER,
};

@Injectable()
export class ProfileService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly verificationService: VerificationService,
		private readonly companiesService: CompaniesService,
		private readonly notificationsService: NotificationsService,
		private readonly uploadService: UploadService,
		private readonly aboutMeAiService: AboutMeAiService,
		private readonly profileAssistAiService: ProfileAssistAiService,
	) {}

	/** Full include used by every GET-profile query */
	private get profileInclude() {
		return {
			photos:        { orderBy: { sortOrder: 'asc' as const } },
			educations:    { orderBy: { sortOrder: 'asc' as const } },
			employments:   { orderBy: { sortOrder: 'asc' as const } },
			businesses:    { orderBy: { sortOrder: 'asc' as const } },
			incomeSources: { orderBy: { sortOrder: 'asc' as const } },
			siblings:      { orderBy: { sortOrder: 'asc' as const } },
			relatives:     { orderBy: { sortOrder: 'asc' as const } },
			addresses:     { orderBy: { sortOrder: 'asc' as const } },
			invites: {
				where: { direction: InviteDirection.TO_CANDIDATE },
				take: 1,
			},
			candidateUser: {
				select: {
					id: true,
					email: true,
					phone: true,
					phoneCountryCode: true,
					emailVerified: true,
					phoneVerified: true,
					isActive: true,
					isBanned: true,
					lastSeenAt: true,
					settings: {
						select: {
							profileVisible: true,
							photoVisibility: true,
							showOnlineStatus: true,
							readReceipts: true,
							allowDirectFirstMessage: true,
							accountPaused: true,
							accountPausedUntil: true,
						},
					},
					referredByManager: {
						select: { id: true, groupName: true, slug: true },
					},
				},
			},
			createdByUser: {
				select: {
					id: true,
					fullName: true,
					email: true,
					phone: true,
					phoneCountryCode: true,
					emailVerified: true,
					phoneVerified: true,
					isActive: true,
					isBanned: true,
					lastSeenAt: true,
					settings: {
						select: {
							profileVisible: true,
							photoVisibility: true,
							showOnlineStatus: true,
							readReceipts: true,
							allowDirectFirstMessage: true,
							accountPaused: true,
							accountPausedUntil: true,
						},
					},
					referredByManager: {
						select: { id: true, groupName: true, slug: true },
					},
				},
			},
		};
	}

	async findById(id: string, actor?: AuthenticatedUser) {
		const profile = await this.prisma.profile.findUnique({
			where: { id },
			include: this.profileInclude,
		});

		if (!profile) {
			throw new NotFoundException('Profile not found');
		}

		if (actor && (actor.role === Role.CANDIDATE || actor.role === Role.CREATOR)) {
			const isOwnProfile =
				profile.createdByUserId === actor.userId
				|| profile.candidateUserId === actor.userId;
			if (!isOwnProfile) {
				// Align with Discover: pending profiles are viewable; rejected stay hidden.
				if (profile.verificationStatus === 'REJECTED') {
					throw new NotFoundException('Profile not found');
				}
				await this.assertProfileVisibleToActor(profile, actor);
				await this.verificationService.assertAndRecordBrowseView(actor, profile.id, {
					isOwnProfile: false,
				});
			}
			await this.logProfileVisit(actor, profile.id, profile.createdByUserId, profile.candidateUserId);
		}

		const owner = profile.candidateUser || profile.createdByUser;
		const profileCompletionScore = estimateProfileCompletionScore(profile);
		const isFullyVerified = resolveIsFullyVerified({
			emailVerified: owner?.emailVerified,
			phoneVerified: owner?.phoneVerified || (profile as { candidatePhoneVerified?: boolean }).candidatePhoneVerified,
			verificationStatus: profile.verificationStatus,
			profileCompletionScore,
		});

		const withHostedLogos = await this.hydrateOrgLogos(profile, { persist: true });

		const payload = {
			...withHostedLogos,
			profileCompletionScore,
			isFullyVerified,
		};

		const isOwnProfile =
			!!actor &&
			(profile.createdByUserId === actor.userId || profile.candidateUserId === actor.userId);
		const isStaff =
			!!actor &&
			(actor.role === Role.ADMIN || actor.role === Role.STAFF || actor.role === Role.COMMUNITY_MANAGER);

		return this.redactProfileContacts(payload, { keepContacts: isOwnProfile || isStaff });
	}

	/** Minimize contact PII for non-owners (DPDP purpose limitation + matrimony safety). */
	private redactProfileContacts<T extends Record<string, any>>(
		profile: T,
		opts: { keepContacts: boolean },
	): T {
		if (opts.keepContacts) return profile;

		const scrubUser = (user: any) => {
			if (!user || typeof user !== 'object') return user;
			const { email: _e, phone: _p, pendingEmail: _pe, pendingPhone: _pp, ...rest } = user;
			return {
				...rest,
				email: null,
				phone: null,
				pendingEmail: null,
				pendingPhone: null,
			};
		};

		const scrubMobileRows = (rows: any[] | undefined) =>
			Array.isArray(rows)
				? rows.map((row) => (row && typeof row === 'object' ? { ...row, mobile: null } : row))
				: rows;

		return {
			...profile,
			candidateEmail: null,
			candidatePhone: null,
			candidatePhoneCountryCode: null,
			fatherMobile: null,
			motherMobile: null,
			paternalGrandMobile: null,
			paternalGrandmotherMobile: null,
			maternalGrandMobile: null,
			maternalGrandmotherMobile: null,
			candidateUser: scrubUser(profile.candidateUser),
			createdByUser: scrubUser(profile.createdByUser),
			siblings: scrubMobileRows(profile.siblings),
			relatives: scrubMobileRows(profile.relatives),
		};
	}

	private async assertProfileVisibleToActor(
		profile: {
			id: string;
			createdByUserId: string;
			candidateUserId: string | null;
			createdByUser: {
				isActive?: boolean;
				isBanned?: boolean;
				settings: {
					profileVisible: boolean;
					photoVisibility: string;
					accountPaused?: boolean;
					accountPausedUntil?: Date | string | null;
				} | null;
			};
			candidateUser: {
				isActive?: boolean;
				isBanned?: boolean;
				settings: {
					profileVisible: boolean;
					photoVisibility: string;
					accountPaused?: boolean;
					accountPausedUntil?: Date | string | null;
				} | null;
			} | null;
			photos: unknown[];
		},
		actor: AuthenticatedUser,
	) {
		const owner = profile.candidateUser || profile.createdByUser;
		if (!owner || owner.isActive === false || owner.isBanned === true) {
			throw new NotFoundException('Profile not found');
		}
		if (owner.settings?.profileVisible === false) {
			throw new NotFoundException('Profile not found');
		}
		if (owner.settings?.accountPaused === true) {
			const until = owner.settings.accountPausedUntil
				? new Date(owner.settings.accountPausedUntil).getTime()
				: null;
			if (!until || until > Date.now()) {
				throw new NotFoundException('Profile not found');
			}
		}

		const viewerProfile = await this.prisma.profile.findFirst({
			where: actor.role === Role.CANDIDATE
				? { candidateUserId: actor.userId }
				: { createdByUserId: actor.userId },
			orderBy: { createdAt: 'desc' },
			select: { id: true },
		});
		const targetOwnerUserId = profile.candidateUserId || profile.createdByUserId;
		const blocked = await this.prisma.profileBlock.findFirst({
			where: {
				OR: [
					{ blockerUserId: actor.userId, blockedProfileId: profile.id },
					...(viewerProfile
						? [{ blockerUserId: targetOwnerUserId, blockedProfileId: viewerProfile.id }]
						: []),
				],
			},
			select: { id: true },
		});
		if (blocked) throw new NotFoundException('Profile not found');

		const photoVisibility = owner.settings?.photoVisibility || 'CANDIDATES';
		const isOwnProfile =
			profile.createdByUserId === actor.userId
			|| (profile.candidateUserId != null && profile.candidateUserId === actor.userId);
		profile.photos = filterPhotosForViewer(
			profile.photos as Array<{ url?: string | null; isPrimary?: boolean; sortOrder?: number }>,
			photoVisibility,
			actor.role,
			isOwnProfile,
		);
	}

	private async logProfileVisit(
		actor: AuthenticatedUser,
		targetProfileId: string,
		targetCreatedByUserId: string,
		targetCandidateUserId: string | null,
	) {
		const isOwnProfile =
			targetCreatedByUserId === actor.userId ||
			(targetCandidateUserId ? targetCandidateUserId === actor.userId : false);

		if (isOwnProfile) {
			return;
		}

		// Reciprocal privacy: viewer with who-viewed OFF leaves no footprint.
		const viewerSettings = await this.prisma.userSettings.findUnique({
			where: { userId: actor.userId },
			select: { showWhoViewedProfile: true },
		});
		if (viewerSettings && viewerSettings.showWhoViewedProfile === false) {
			return;
		}

		const dedupeWindowStart = new Date(Date.now() - 30 * 60 * 1000);
		const existing = await this.prisma.$queryRaw<Array<{ id: string }>>`
			SELECT "id"
			FROM "profile_visits"
			WHERE "viewerUserId" = ${actor.userId}
			  AND "targetProfileId" = ${targetProfileId}
			  AND "viewedAt" >= ${dedupeWindowStart}
			LIMIT 1
		`;

		if (existing.length > 0) {
			return;
		}

		await this.prisma.$executeRaw`
			INSERT INTO "profile_visits" ("id", "viewerUserId", "targetProfileId", "viewedAt")
			VALUES (${`pv_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`}, ${actor.userId}, ${targetProfileId}, NOW())
		`;

		// Candidate-only notify (creators never receive who-viewed).
		if (targetCandidateUserId) {
			await this.notificationsService.notifyProfileViewed({
				viewerUserId: actor.userId,
				targetProfileId,
				candidateUserId: targetCandidateUserId,
			});
		}
	}

	/**
	 * Return the profile that belongs to the calling user.
	 * - CANDIDATE → profile where candidateUserId = userId
	 * - CREATOR   → most recently created profile where createdByUserId = userId
	 * - ADMIN/STAFF → 400 (they have no personal profile)
	 */
	async findMyProfile(userId: string, role: Role) {
		if (role === Role.ADMIN || role === Role.STAFF) {
			throw new BadRequestException('Admin and Staff accounts do not have a personal profile');
		}

		let profile;

		if (role === Role.CANDIDATE) {
			profile = await this.prisma.profile.findUnique({
				where: { candidateUserId: userId },
				include: this.profileInclude,
			});
		} else {
			// CREATOR — find the most recent profile they created
			profile = await this.prisma.profile.findFirst({
				where: { createdByUserId: userId },
				orderBy: { createdAt: 'desc' },
				include: this.profileInclude,
			});
		}

		if (!profile) {
			throw new NotFoundException('Profile not found');
		}

		return this.hydrateOrgLogos(profile, { persist: true });
	}

	/**
	 * Profile UI only renders non-logo.dev URLs. Upgrade Logo.dev preview URLs
	 * to S3-hosted copies (cache hit or one-time mirror) so college/company logos show.
	 */
	private async hydrateOrgLogos<
		T extends {
			educations?: Array<{
				id?: string;
				collegeDomain?: string | null;
				collegeLogoUrl?: string | null;
			}>;
			employments?: Array<{
				id?: string;
				companyDomain?: string | null;
				companyLogoUrl?: string | null;
			}>;
		},
	>(profile: T, options?: { persist?: boolean }): Promise<T> {
		const educations = Array.isArray(profile.educations) ? profile.educations : [];
		const employments = Array.isArray(profile.employments) ? profile.employments : [];

		const nextEducations = await Promise.all(
			educations.map(async (edu) => {
				const current = String(edu.collegeLogoUrl || '').trim();
				if (current && !/logo\.dev/i.test(current)) {
					return edu;
				}
				const hosted = await this.companiesService.resolvePersistedLogoUrl(
					edu.collegeDomain || '',
					current,
					'profile-hydrate',
					{ allowMirror: true },
				);
				if (options?.persist && edu.id && hosted && hosted !== current) {
					void this.prisma.profileEducation
						.update({ where: { id: edu.id }, data: { collegeLogoUrl: hosted } })
						.catch(() => undefined);
				}
				return { ...edu, collegeLogoUrl: hosted || null };
			}),
		);

		const nextEmployments = await Promise.all(
			employments.map(async (emp) => {
				const current = String(emp.companyLogoUrl || '').trim();
				if (current && !/logo\.dev/i.test(current)) {
					return emp;
				}
				const hosted = await this.companiesService.resolvePersistedLogoUrl(
					emp.companyDomain || '',
					current,
					'profile-hydrate',
					{ allowMirror: true },
				);
				if (options?.persist && emp.id && hosted && hosted !== current) {
					void this.prisma.profileEmployment
						.update({ where: { id: emp.id }, data: { companyLogoUrl: hosted } })
						.catch(() => undefined);
				}
				return { ...emp, companyLogoUrl: hosted || null };
			}),
		);

		return {
			...profile,
			educations: nextEducations,
			employments: nextEmployments,
		};
	}

	async updateStep1(id: string, actor: AuthenticatedUser, dto: Step1Dto) {
		const profile = await this.prisma.profile.findUnique({ where: { id } });
		if (!profile) {
			throw new NotFoundException('Profile not found');
		}

		this.assertCanEditStep1(profile, actor);

		const profileData: {
			profileFor?: ProfileFor;
			profileForOther?: string | null;
			creatorRelation?: string | null;
			candidateFullName?: string;
			candidateEmail?: string | null;
			candidatePhone?: string | null;
			candidateGender?: string | null;
			candidateDateOfBirth?: Date | null;
		} = {};

		if (dto.profileFor) {
			profileData.profileFor = PROFILE_FOR_MAP[dto.profileFor];
			if (!profileData.profileFor) {
				throw new BadRequestException('Invalid profileFor value');
			}
			const selfOwned =
				Boolean(profile.candidateUserId)
				&& profile.createdByUserId === profile.candidateUserId;
			if (selfOwned && profileData.profileFor !== ProfileFor.SELF) {
				throw new BadRequestException(
					'Self-managed profiles must keep profileFor as Self',
				);
			}
		}

		if (dto.profileForOther !== undefined) {
			profileData.profileForOther = dto.profileForOther || null;
		}
		if (dto.creatorRelation !== undefined) {
			profileData.creatorRelation = dto.creatorRelation || null;
		}
		if (dto.candidateFullName !== undefined) {
			profileData.candidateFullName = dto.candidateFullName;
		}
		if (dto.candidateEmail !== undefined) {
			const nextEmail = dto.candidateEmail
				? dto.candidateEmail.trim().toLowerCase()
				: null;
			const currentEmail = (profile.candidateEmail || '').trim().toLowerCase() || null;
			if (nextEmail !== currentEmail) {
				throw new BadRequestException(
					'Email can only be changed with OTP verification from My Profile or Settings.',
				);
			}
			profileData.candidateEmail = nextEmail;
		}
		if (dto.candidatePhone !== undefined) {
			const nextPhone = dto.candidatePhone
				? dto.candidatePhone.replace(/\D/g, '')
				: null;
			const currentPhone = (profile.candidatePhone || '').replace(/\D/g, '') || null;
			if (nextPhone !== currentPhone) {
				throw new BadRequestException(
					'Phone can only be changed with OTP verification from My Profile or Settings.',
				);
			}
			profileData.candidatePhone = nextPhone;
		}
		if (dto.candidateGender !== undefined) {
			profileData.candidateGender = dto.candidateGender || null;
		}
		const clearKundaliDerived =
			dto.candidateDateOfBirth !== undefined
			&& (
				!dto.candidateDateOfBirth
				|| this.normalizeDateKey(dto.candidateDateOfBirth)
					!== this.normalizeDateKey(profile.candidateDateOfBirth)
			);

		if (dto.candidateDateOfBirth !== undefined) {
			profileData.candidateDateOfBirth = dto.candidateDateOfBirth
				? this.parseOptionalDate(dto.candidateDateOfBirth)
				: null;
			if (profileData.candidateDateOfBirth) {
				this.assertMinimumAge(
					profileData.candidateDateOfBirth,
					dto.candidateGender || profile.candidateGender,
				);
			}
		}

		const updated = await this.prisma.$transaction(async (tx) => {
			const p = await tx.profile.update({
				where: { id },
				data: {
					...profileData,
					...(clearKundaliDerived
						? { rashi: null, nakshatra: null, manglik: null }
						: {}),
				},
			});

			if (p.candidateUserId) {
				const userData: { email?: string | null; phone?: string | null } = {};
				if (profileData.candidateEmail !== undefined) {
					userData.email = profileData.candidateEmail;
				}
				if (profileData.candidatePhone !== undefined) {
					userData.phone = profileData.candidatePhone;
				}

				if (Object.keys(userData).length > 0) {
					await tx.user.update({
						where: { id: p.candidateUserId },
						data: userData,
					});
				}
			}

			return p;
		});

		return updated;
	}

	private assertCanEditStep1(
		profile: { createdByUserId: string; candidateUserId: string | null },
		actor: AuthenticatedUser,
	): void {
		if (actor.role === Role.ADMIN) {
			return;
		}

		if (actor.role === Role.CREATOR && profile.createdByUserId === actor.userId) {
			return;
		}

		if (
			actor.role === Role.CANDIDATE &&
			profile.candidateUserId &&
			profile.candidateUserId === actor.userId
		) {
			return;
		}

		throw new ForbiddenException('You are not allowed to edit this profile');
	}

	private parseOptionalDate(value: string): Date {
		const parsed = new Date(value);
		if (Number.isNaN(parsed.getTime())) {
			throw new BadRequestException('Invalid date format');
		}
		return parsed;
	}

	private normalizeDateKey(value: string | Date | null | undefined): string {
		if (!value) return '';
		if (value instanceof Date) {
			if (Number.isNaN(value.getTime())) return '';
			const y = value.getUTCFullYear();
			const m = String(value.getUTCMonth() + 1).padStart(2, '0');
			const d = String(value.getUTCDate()).padStart(2, '0');
			return `${y}-${m}-${d}`;
		}
		const text = String(value).trim();
		if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
		const parsed = new Date(text);
		if (Number.isNaN(parsed.getTime())) return '';
		const y = parsed.getUTCFullYear();
		const m = String(parsed.getUTCMonth() + 1).padStart(2, '0');
		const d = String(parsed.getUTCDate()).padStart(2, '0');
		return `${y}-${m}-${d}`;
	}

	/** Same floor as signup: Female 18+, otherwise 21+. */
	private assertMinimumAge(dob: Date, gender: string | null | undefined): void {
		const minAge = String(gender || '').toLowerCase() === 'female' ? 18 : 21;
		const today = new Date();
		const cutoff = new Date(
			Date.UTC(today.getUTCFullYear() - minAge, today.getUTCMonth(), today.getUTCDate()),
		);
		const dobUtc = new Date(Date.UTC(dob.getUTCFullYear(), dob.getUTCMonth(), dob.getUTCDate()));
		if (dobUtc.getTime() > cutoff.getTime()) {
			throw new BadRequestException(`Minimum age is ${minAge} years`);
		}
	}

	// ────────────────────────────── Step 2 ──────────────────────────────

	/**
	 * Generate a matrimonial About Me from profile facts (Gemini when configured,
	 * otherwise a deterministic template) and persist it on the profile.
	 */
	async generateAboutMe(id: string, actor: AuthenticatedUser) {
		const profile = await this.prisma.profile.findUnique({
			where: { id },
			include: {
				educations: { orderBy: { sortOrder: 'asc' }, take: 1 },
				employments: { orderBy: { sortOrder: 'asc' }, take: 1 },
				businesses: { orderBy: { sortOrder: 'asc' }, take: 1 },
			},
		});
		if (!profile) throw new NotFoundException('Profile not found');
		this.assertCanEdit(profile, actor);

		const education = profile.educations[0];
		const employment = profile.employments[0];
		const business = profile.businesses[0];
		const city =
			profile.currentCity === 'Other'
				? profile.currentCityOther
				: profile.currentCity;
		const state =
			profile.currentState === 'Other'
				? profile.currentStateOther
				: profile.currentState;
		const age = profile.candidateDateOfBirth
			? Math.floor(
					(Date.now() - new Date(profile.candidateDateOfBirth).getTime()) /
						(1000 * 60 * 60 * 24 * 365.25),
				)
			: null;

		const { about, source } = await this.aboutMeAiService.generateAbout({
			firstName: profile.candidateFirstName,
			fullName: profile.candidateFullName,
			gender: profile.candidateGender,
			age,
			height: profile.height,
			currentCity: city,
			currentState: state,
			occupation:
				profile.occupation ||
				employment?.designation ||
				business?.businessName ||
				null,
			companyName: employment?.companyName || business?.businessName || null,
			employmentStatus: profile.employmentStatus,
			educationLevel: education?.level || null,
			degreeType: education?.degreeType || education?.degreeTypeOther || null,
			fieldOfStudy: education?.fieldOfStudy || null,
			collegeName: education?.collegeName || education?.universityName || null,
			hobbies: profile.hobbies || [],
			motherTongue: profile.motherTongueOther || profile.motherTongue,
			community: profile.community,
			maritalStatus: profile.maritalStatus,
		});

		const updated = await this.prisma.profile.update({
			where: { id },
			data: { about },
			select: { id: true, about: true },
		});

		return { ...updated, source };
	}

	/** First-message icebreakers from actor + target profile facts. */
	async generateIcebreakers(actor: AuthenticatedUser, targetProfileId: string) {
		const targetId = String(targetProfileId || '').trim();
		if (!targetId) throw new BadRequestException('targetProfileId is required');

		const [actorProfile, targetProfile] = await Promise.all([
			this.prisma.profile.findFirst({
				where:
					actor.role === Role.CREATOR
						? { createdByUserId: actor.userId }
						: { candidateUserId: actor.userId },
				include: {
					educations: { orderBy: { sortOrder: 'asc' }, take: 1 },
					employments: { orderBy: { sortOrder: 'asc' }, take: 1 },
					businesses: { orderBy: { sortOrder: 'asc' }, take: 1 },
					_count: { select: { photos: true } },
				},
				orderBy: { updatedAt: 'desc' },
			}),
			this.prisma.profile.findUnique({
				where: { id: targetId },
				include: {
					educations: { orderBy: { sortOrder: 'asc' }, take: 1 },
					employments: { orderBy: { sortOrder: 'asc' }, take: 1 },
					businesses: { orderBy: { sortOrder: 'asc' }, take: 1 },
					_count: { select: { photos: true } },
				},
			}),
		]);

		if (!targetProfile) throw new NotFoundException('Profile not found');
		if (!actorProfile) {
			throw new BadRequestException('Your profile is required to suggest messages');
		}
		if (actorProfile.id === targetProfile.id) {
			throw new BadRequestException('Cannot generate icebreakers for your own profile');
		}

		return this.profileAssistAiService.generateIcebreakers(
			this.toAssistFacts(actorProfile),
			this.toAssistFacts(targetProfile),
		);
	}

	/** Photo tips for the photos step. */
	async generatePhotoTips(id: string, actor: AuthenticatedUser) {
		const profile = await this.prisma.profile.findUnique({
			where: { id },
			include: {
				educations: { orderBy: { sortOrder: 'asc' }, take: 1 },
				employments: { orderBy: { sortOrder: 'asc' }, take: 1 },
				businesses: { orderBy: { sortOrder: 'asc' }, take: 1 },
				_count: { select: { photos: true } },
			},
		});
		if (!profile) throw new NotFoundException('Profile not found');
		this.assertCanEdit(profile, actor);
		return this.profileAssistAiService.generatePhotoTips(this.toAssistFacts(profile));
	}

	private toAssistFacts(profile: {
		candidateFirstName?: string | null;
		candidateFullName?: string | null;
		candidateGender?: string | null;
		candidateDateOfBirth?: Date | null;
		currentCity?: string | null;
		currentCityOther?: string | null;
		currentState?: string | null;
		currentStateOther?: string | null;
		occupation?: string | null;
		employmentStatus?: string | null;
		about?: string | null;
		hobbies?: string[] | null;
		motherTongue?: string | null;
		motherTongueOther?: string | null;
		community?: string | null;
		maritalStatus?: string | null;
		fatherName?: string | null;
		fatherMobile?: string | null;
		fatherIsDeceased?: boolean | null;
		motherName?: string | null;
		motherMobile?: string | null;
		motherIsDeceased?: boolean | null;
		birthPlace?: string | null;
		birthTime?: string | null;
		prefAgeMin?: number | null;
		prefAgeMax?: number | null;
		prefLocations?: string[] | null;
		educations?: Array<{
			level?: string | null;
			degreeType?: string | null;
			fieldOfStudy?: string | null;
		}>;
		employments?: Array<{ designation?: string | null; companyName?: string | null }>;
		businesses?: Array<{ businessName?: string | null }>;
		_count?: { photos?: number; siblings?: number };
	}): AssistProfileFacts {
		const education = profile.educations?.[0];
		const employment = profile.employments?.[0];
		const business = profile.businesses?.[0];
		const city =
			profile.currentCity === 'Other' ? profile.currentCityOther : profile.currentCity;
		const state =
			profile.currentState === 'Other' ? profile.currentStateOther : profile.currentState;
		const age = profile.candidateDateOfBirth
			? Math.floor(
					(Date.now() - new Date(profile.candidateDateOfBirth).getTime()) /
						(1000 * 60 * 60 * 24 * 365.25),
				)
			: null;
		const photoCount = profile._count?.photos ?? 0;
		return {
			firstName: profile.candidateFirstName,
			fullName: profile.candidateFullName,
			gender: profile.candidateGender,
			age,
			currentCity: city,
			currentState: state,
			occupation:
				profile.occupation ||
				employment?.designation ||
				business?.businessName ||
				null,
			companyName: employment?.companyName || business?.businessName || null,
			educationLevel: education?.level || null,
			degreeType: education?.degreeType || null,
			fieldOfStudy: education?.fieldOfStudy || null,
			hobbies: profile.hobbies || [],
			motherTongue: profile.motherTongueOther || profile.motherTongue,
			community: profile.community,
			maritalStatus: profile.maritalStatus,
			about: profile.about,
			photoCount,
			hasAbout: Boolean(String(profile.about || '').trim()),
			hasEducation: Boolean(education?.level || education?.degreeType),
			hasEmployment: Boolean(
				profile.occupation ||
					employment?.designation ||
					business?.businessName ||
					profile.employmentStatus,
			),
			hasFamily: areParentsCompleteForFamily(profile),
			hasHobbies: (profile.hobbies || []).filter(Boolean).length > 0,
			hasKundali: Boolean(profile.birthPlace || profile.birthTime),
			hasPartnerPrefs: Boolean(
				profile.prefAgeMin ||
					profile.prefAgeMax ||
					(profile.prefLocations || []).length,
			),
		};
	}

	async updateStep2(id: string, actor: AuthenticatedUser, dto: Step2Dto) {
		const profile = await this.prisma.profile.findUnique({ where: { id } });
		if (!profile) throw new NotFoundException('Profile not found');
		this.assertCanEdit(profile, actor);

		const birthPlaceChanged =
			dto.birthPlace !== undefined && dto.birthPlace.trim() !== (profile.birthPlace || '').trim();
		const birthTimeChanged =
			dto.birthTime !== undefined
			&& String(dto.birthTime || '').trim() !== String(profile.birthTime || '').trim();
		const birthCoordinatesProvided =
			dto.birthLatitude !== undefined && dto.birthLongitude !== undefined;
		const currentCoordinatesProvided =
			dto.currentLatitude !== undefined && dto.currentLongitude !== undefined;
		const currentCityTouched = dto.currentCity !== undefined;
		const clearKundaliDerived = birthPlaceChanged || birthTimeChanged || birthCoordinatesProvided;

		return this.prisma.profile.update({
			where: { id },
			data: {
				community:          dto.community          ?? undefined,
				maritalStatus:      dto.maritalStatus      ?? undefined,
				gotra:              dto.gotra              ?? undefined,
				gotraOther:         dto.gotraOther         ?? undefined,
				kuldevi:            dto.kuldevi            ?? undefined,
				motherTongue:       dto.motherTongue       ?? undefined,
				motherTongueOther:  dto.motherTongueOther  ?? undefined,
				religiousPractice:  dto.religiousPractice  ?? undefined,
				nativePlace:        dto.nativePlace        ?? undefined,
				currentCity:         dto.currentCity         ?? undefined,
				currentCityOther:    dto.currentCityOther    ?? undefined,
				currentState:        dto.currentState        ?? undefined,
				currentStateOther:   dto.currentStateOther   ?? undefined,
				currentCountry:      dto.currentCountry      ?? undefined,
				currentCountryOther: dto.currentCountryOther ?? undefined,
				currentLatitude: currentCoordinatesProvided
					? dto.currentLatitude
					: currentCityTouched ? null : undefined,
				currentLongitude: currentCoordinatesProvided
					? dto.currentLongitude
					: currentCityTouched ? null : undefined,
				about:              dto.about              ?? undefined,
				expectations:       dto.expectations       ?? undefined,
				expectationsOther:  dto.expectationsOther  ?? undefined,
				prefAgeMin:         dto.prefAgeMin !== undefined ? dto.prefAgeMin : undefined,
				prefAgeMax:         dto.prefAgeMax !== undefined ? dto.prefAgeMax : undefined,
				prefHeightMin:      dto.prefHeightMin !== undefined ? dto.prefHeightMin : undefined,
				prefHeightMax:      dto.prefHeightMax !== undefined ? dto.prefHeightMax : undefined,
				prefIncomeMinLpa:   dto.prefIncomeMinLpa !== undefined ? dto.prefIncomeMinLpa : undefined,
				prefMaritalStatuses: dto.prefMaritalStatuses !== undefined ? dto.prefMaritalStatuses : undefined,
				prefEducationLevels: dto.prefEducationLevels !== undefined ? dto.prefEducationLevels : undefined,
				prefLocations:      dto.prefLocations !== undefined ? dto.prefLocations : undefined,
				birthName:          dto.birthName          ?? undefined,
				birthPlace:         dto.birthPlace         ?? undefined,
				birthLatitude:      birthCoordinatesProvided
					? dto.birthLatitude
					: birthPlaceChanged ? null : undefined,
				birthLongitude:     birthCoordinatesProvided
					? dto.birthLongitude
					: birthPlaceChanged ? null : undefined,
				birthTimezone:      dto.birthTimezone !== undefined
					? dto.birthTimezone || null
					: (birthPlaceChanged || birthCoordinatesProvided) ? null : undefined,
				birthTime:          dto.birthTime
					? this.normalizeBirthTime(dto.birthTime)
					: dto.birthTime ?? undefined,
				manglik:            clearKundaliDerived
					? null
					: (dto.manglik ?? undefined),
				kundaliAvailable:   dto.kundaliAvailable   ?? undefined,
				rashi:              clearKundaliDerived
					? null
					: (dto.rashi ?? undefined),
				nakshatra:          clearKundaliDerived
					? null
					: (dto.nakshatra ?? undefined),
			},
		});
	}

	// ────────────────────────────── Step 3 ──────────────────────────────

	async updateStep3(id: string, actor: AuthenticatedUser, dto: Step3Dto) {
		const profile = await this.prisma.profile.findUnique({ where: { id } });
		if (!profile) throw new NotFoundException('Profile not found');
		this.assertCanEdit(profile, actor);

		const photoRows =
			dto.photos === undefined
				? null
				: dto.photos.filter((photo) => photo.url || photo.storageKey);
		if (photoRows) {
			for (const photo of photoRows) {
				const key = String(photo.storageKey || '').trim();
				if (!key) continue;
				await this.uploadService.assertValidUploadedImage(
					actor.userId,
					key,
					'profile-photos',
				);
			}
		}

		const result = await this.prisma.$transaction(async (tx) => {
			await tx.profile.update({
				where: { id },
				data: {
					height:              dto.height              ?? undefined,
					bloodGroup:          dto.bloodGroup          ?? undefined,
					disability:          dto.disability          ?? undefined,
					disabilityOther:     dto.disabilityOther     ?? undefined,
					languagesKnown:      dto.languagesKnown      ?? undefined,
					languagesKnownOther: dto.languagesKnownOther ?? undefined,
					// Lifestyle & Interests — candidate-only (creators cannot write these)
					...(actor.role === Role.CREATOR
						? {}
						: {
								diet:                dto.diet                ?? undefined,
								exercise:            dto.exercise            ?? undefined,
								smoking:             dto.smoking             ?? undefined,
								drinking:            dto.drinking            ?? undefined,
								hobbies:             dto.hobbies             ?? undefined,
								favCuisine:          dto.favCuisine          ?? undefined,
								favCuisineOther:     dto.favCuisineOther     ?? undefined,
								favMusic:            dto.favMusic            ?? undefined,
								favMusicOther:       dto.favMusicOther       ?? undefined,
								favSports:           dto.favSports           ?? undefined,
								favSportsOther:      dto.favSportsOther      ?? undefined,
								favMovies:           dto.favMovies           ?? undefined,
								favMoviesOther:      dto.favMoviesOther      ?? undefined,
								favTravel:           dto.favTravel           ?? undefined,
								favTravelOther:      dto.favTravelOther      ?? undefined,
							}),
				},
			});

			if (photoRows !== null) {
				await tx.profilePhoto.deleteMany({ where: { profileId: id } });
				if (photoRows.length > 0) {
					await tx.profilePhoto.createMany({
						data: photoRows.map((photo, index) => ({
							profileId: id,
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
				where: { id },
				include: this.profileInclude,
			});
		});

		// Generate card/thumb variants in the background (never block the edit response).
		void this.uploadService.ensureVariantsForProfile(id).catch(() => undefined);
		return result;
	}

	// ────────────────────────────── Step 4 ──────────────────────────────

	async updateStep4(id: string, actor: AuthenticatedUser, dto: Step4Dto) {
		const profile = await this.prisma.profile.findUnique({ where: { id } });
		if (!profile) throw new NotFoundException('Profile not found');
		this.assertCanEdit(profile, actor);

		const educationRows =
			dto.educations === undefined
				? null
				: await Promise.all(
						dto.educations.slice(0, 3).map(async (e, i) => ({
							profileId: id,
							level: e.level,
							levelOther: e.levelOther,
							degreeType: e.degreeType,
							degreeTypeOther: e.degreeTypeOther,
							fieldOfStudy: e.fieldOfStudy,
							collegeName: e.collegeName,
							universityName: e.universityName,
							collegeDomain: e.collegeDomain,
							collegeLogoUrl:
								(await this.companiesService.resolvePersistedLogoUrl(
									e.collegeDomain || '',
									e.collegeLogoUrl || '',
									actor.userId,
									{ allowMirror: true },
								)) || null,
							collegeCity: e.collegeCity,
							collegeCityOther: e.collegeCityOther,
							collegeState: e.collegeState,
							collegeStateOther: e.collegeStateOther,
							collegeCountry: e.collegeCountry,
							collegeCountryOther: e.collegeCountryOther,
							cgpa: e.cgpa,
							passingYear: e.passingYear,
							sortOrder: e.sortOrder ?? i,
						})),
					);

		const employmentRows =
			dto.employments === undefined
				? null
				: await Promise.all(
						dto.employments.map(async (e, i) => ({
							profileId: id,
							designation: e.designation,
							employerType: e.employerType,
							companyName: e.companyName,
							companyDomain: e.companyDomain,
							companyLogoUrl:
								(await this.companiesService.resolvePersistedLogoUrl(
									e.companyDomain || '',
									e.companyLogoUrl || '',
									actor.userId,
									{ allowMirror: true },
								)) || null,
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
					);

		return this.prisma.$transaction(async (tx) => {
			const currentCoordinatesProvided =
				dto.currentLatitude !== undefined && dto.currentLongitude !== undefined;
			const workCoordinatesProvided =
				dto.workLatitude !== undefined && dto.workLongitude !== undefined;
			const currentCityTouched = dto.currentCity !== undefined;
			const workCityTouched = dto.workCity !== undefined;

			// Scalar employment meta fields
			await tx.profile.update({
				where: { id },
				data: {
					employmentStatus: dto.employmentStatus ?? undefined,
					workType:         dto.workType         ?? undefined,
					leaveDays:        dto.leaveDays        ?? undefined,
					leaveDaysCustom:  dto.leaveDaysCustom  ?? undefined,
					occupation:       dto.occupation       ?? undefined,
					annualIncome:     dto.annualIncome     ?? undefined,
					annualIncomeCurrency: dto.annualIncomeCurrency ?? undefined,
					workCity:         dto.workCity         ?? undefined,
					workCityOther:    dto.workCityOther    ?? undefined,
					workState:        dto.workState        ?? undefined,
					workStateOther:   dto.workStateOther   ?? undefined,
					workCountry:      dto.workCountry      ?? undefined,
					workCountryOther: dto.workCountryOther ?? undefined,
					workLatitude: workCoordinatesProvided
						? dto.workLatitude
						: workCityTouched ? null : undefined,
					workLongitude: workCoordinatesProvided
						? dto.workLongitude
						: workCityTouched ? null : undefined,
					currentCity:         dto.currentCity         ?? undefined,
					currentCityOther:    dto.currentCityOther    ?? undefined,
					currentState:        dto.currentState        ?? undefined,
					currentStateOther:   dto.currentStateOther   ?? undefined,
					currentCountry:      dto.currentCountry      ?? undefined,
					currentCountryOther: dto.currentCountryOther ?? undefined,
					currentLatitude: currentCoordinatesProvided
						? dto.currentLatitude
						: currentCityTouched ? null : undefined,
					currentLongitude: currentCoordinatesProvided
						? dto.currentLongitude
						: currentCityTouched ? null : undefined,
					studentCourse:    dto.studentCourse    ?? undefined,
					expectedYear:     dto.expectedYear     ?? undefined,
					notWorkingReason: dto.notWorkingReason ?? undefined,
				},
			});

			// Replace nested arrays only when provided
			if (educationRows !== null) {
				await tx.profileEducation.deleteMany({ where: { profileId: id } });
				if (educationRows.length > 0) {
					await tx.profileEducation.createMany({
						data: educationRows,
					});
				}
			}

			if (employmentRows !== null) {
				await tx.profileEmployment.deleteMany({ where: { profileId: id } });
				if (employmentRows.length > 0) {
					await tx.profileEmployment.createMany({
						data: employmentRows,
					});
				}
			}

			if (dto.businesses !== undefined) {
				await tx.profileBusiness.deleteMany({ where: { profileId: id } });
				if (dto.businesses.length > 0) {
					await tx.profileBusiness.createMany({
						data: dto.businesses.map((b, i) => ({
							profileId:      id,
							businessName:   b.businessName,
							businessAddress:b.businessAddress,
							businessType:   b.businessType,
							businessTypeOther: b.businessType === 'Other' ? b.businessTypeOther : null,
							businessNature: b.businessNature,
							annualTurnover: b.annualTurnover,
							annualTurnoverCurrency: b.annualTurnoverCurrency,
							employeeCount:  b.employeeCount,
							isCurrent:      b.isCurrent ?? false,
							sortOrder:      b.sortOrder ?? i,
						})),
					});
				}
			}

			if (dto.incomeSources !== undefined) {
				await tx.profileIncomeSource.deleteMany({ where: { profileId: id } });
				if (dto.incomeSources.length > 0) {
					await tx.profileIncomeSource.createMany({
						data: dto.incomeSources.map((s, i) => ({
							profileId:   id,
							source:      s.source,
							sourceOther: s.sourceOther,
							amount:      s.amount,
							amountCurrency: s.amountCurrency,
							sortOrder:   s.sortOrder ?? i,
						})),
					});
				}
			}

			return tx.profile.findUnique({
				where: { id },
				include: {
					educations:   true,
					employments:  true,
					businesses:   true,
					incomeSources:true,
				},
			});
		});
	}

	// ────────────────────────────── Step 5 ──────────────────────────────

	async updateStep5(id: string, actor: AuthenticatedUser, dto: Step5Dto) {
		const profile = await this.prisma.profile.findUnique({ where: { id } });
		if (!profile) throw new NotFoundException('Profile not found');
		this.assertCanEdit(profile, actor);

		return this.prisma.$transaction(async (tx) => {
			// Family scalar fields
			await tx.profile.update({
				where: { id },
				data: {
					familyType:              dto.familyType              ?? undefined,
					livesWithParents:        dto.livesWithParents === undefined
						? undefined
						: dto.livesWithParents,
					fatherName:              dto.fatherName              ?? undefined,
					fatherOccupation:        dto.fatherOccupation        ?? undefined,
					fatherMobile:            dto.fatherMobile            ?? undefined,
					fatherCity:              dto.fatherCity              ?? undefined,
					fatherIsDeceased:        dto.fatherIsDeceased        ?? undefined,
					motherName:              dto.motherName              ?? undefined,
					motherOccupation:        dto.motherOccupation        ?? undefined,
					motherMobile:            dto.motherMobile            ?? undefined,
					motherCity:              dto.motherCity              ?? undefined,
					motherIsDeceased:        dto.motherIsDeceased        ?? undefined,
					paternalGrandName:       dto.paternalGrandName       ?? undefined,
					paternalGrandOccupation: dto.paternalGrandOccupation === '' || dto.paternalGrandOccupation == null
						? null
						: dto.paternalGrandOccupation,
					paternalGrandMobile:     dto.paternalGrandMobile     ?? undefined,
					paternalGrandCity:       dto.paternalGrandCity       ?? undefined,
					paternalGrandIsDeceased: dto.paternalGrandIsDeceased ?? undefined,
					paternalGrandmotherName:       dto.paternalGrandmotherName       ?? undefined,
					paternalGrandmotherOccupation: dto.paternalGrandmotherOccupation === '' || dto.paternalGrandmotherOccupation == null
						? null
						: dto.paternalGrandmotherOccupation,
					paternalGrandmotherMobile:     dto.paternalGrandmotherMobile     ?? undefined,
					paternalGrandmotherCity:       dto.paternalGrandmotherCity       ?? undefined,
					paternalGrandmotherIsDeceased: dto.paternalGrandmotherIsDeceased ?? undefined,
					maternalGrandName:       dto.maternalGrandName       ?? undefined,
					maternalGrandOccupation: dto.maternalGrandOccupation === '' || dto.maternalGrandOccupation == null
						? null
						: dto.maternalGrandOccupation,
					maternalGrandMobile:     dto.maternalGrandMobile     ?? undefined,
					maternalGrandCity:       dto.maternalGrandCity       ?? undefined,
					maternalGrandIsDeceased: dto.maternalGrandIsDeceased ?? undefined,
					maternalGrandmotherName:       dto.maternalGrandmotherName       ?? undefined,
					maternalGrandmotherOccupation: dto.maternalGrandmotherOccupation === '' || dto.maternalGrandmotherOccupation == null
						? null
						: dto.maternalGrandmotherOccupation,
					maternalGrandmotherMobile:     dto.maternalGrandmotherMobile     ?? undefined,
					maternalGrandmotherCity:       dto.maternalGrandmotherCity       ?? undefined,
					maternalGrandmotherIsDeceased: dto.maternalGrandmotherIsDeceased ?? undefined,
				},
			});

			if (dto.siblings !== undefined) {
				await tx.profileSibling.deleteMany({ where: { profileId: id } });
				if (dto.siblings.length > 0) {
					await tx.profileSibling.createMany({
						data: dto.siblings.map((s, i) => ({
							profileId:       id,
							type:            (s.type as SiblingType) ?? SiblingType.BROTHER,
							name:            s.name,
							occupation:      s.occupation,
							city:            s.city,
							education:       s.education,
							mobile:          s.mobile,
							isDeceased:      s.isDeceased ?? false,
							isMarried:       s.isMarried ?? false,
							spouseName:      s.spouseName,
							spouseOccupation:s.spouseOccupation,
							spouseCity:      s.spouseCity,
							spouseEducation: s.spouseEducation,
							spouseMobile:    s.spouseMobile,
							spouseIsDeceased:s.spouseIsDeceased ?? false,
							filName:         s.filName,
							filOccupation:   s.filOccupation,
							filCity:         s.filCity,
							filMobile:       s.filMobile,
							filIsDeceased:   s.filIsDeceased ?? false,
							sortOrder:       s.sortOrder ?? i,
						})),
					});
				}
			}

			if (dto.relatives !== undefined) {
				await tx.profileRelative.deleteMany({ where: { profileId: id } });
				if (dto.relatives.length > 0) {
					await tx.profileRelative.createMany({
						data: dto.relatives.map((r, i) => ({
							profileId:      id,
							category:       (r.category as RelativeCategory) ?? RelativeCategory.CUSTOM,
							customRelation: r.customRelation,
							name:           r.name,
							occupation:     r.occupation,
							city:           r.city,
							mobile:         r.mobile,
							isDeceased:     r.isDeceased ?? false,
							sortOrder:      r.sortOrder ?? i,
						})),
					});
				}
			}

			if (dto.addresses !== undefined) {
				await tx.profileAddress.deleteMany({ where: { profileId: id } });
				if (dto.addresses.length > 0) {
					await tx.profileAddress.createMany({
						data: dto.addresses.map((a, i) => ({
							profileId: id,
							label:     a.label,
							line1:     a.line1,
							city:      a.city,
							state:     a.state,
							pincode:   a.pincode,
							sortOrder: a.sortOrder ?? i,
						})),
					});
				}
			}

			return tx.profile.findUnique({
				where: { id },
				include: {
					siblings:  true,
					relatives: true,
					addresses: true,
				},
			});
		});
	}

	// ────────────────────────── Shared helpers ───────────────────────────

	private normalizeBirthTime(value: string): string {
		const trimmed = value.trim().toUpperCase();
		if (/^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/.test(trimmed)) {
			return trimmed;
		}

		const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(trimmed);
		if (!match) {
			throw new BadRequestException('Invalid birth time. Please select hour, minute and AM or PM.');
		}

		const hour24 = Number(match[1]);
		const hour12 = hour24 % 12 || 12;
		const meridian = hour24 >= 12 ? 'PM' : 'AM';
		return `${String(hour12).padStart(2, '0')}:${match[2]} ${meridian}`;
	}

	private assertCanEdit(
		profile: { createdByUserId: string; candidateUserId: string | null },
		actor: AuthenticatedUser,
	): void {
		if (actor.role === Role.ADMIN) return;
		if (actor.role === Role.CREATOR && profile.createdByUserId === actor.userId) return;
		if (
			actor.role === Role.CANDIDATE &&
			profile.candidateUserId &&
			profile.candidateUserId === actor.userId
		) return;
		throw new ForbiddenException('You are not allowed to edit this profile');
	}
}
