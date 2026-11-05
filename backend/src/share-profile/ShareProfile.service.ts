import {
	ForbiddenException,
	Injectable,
	Logger,
	NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { randomBytes } from 'crypto';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { Role } from '../auth/roles.enum';
import { formatPersonDisplayName } from '../common/person-name.util';
import {
	estimateProfileCompletionScore,
	resolveIsFullyVerified,
} from '../profile/profile-verified.util';

/** Public share preview — enough for ProfileView Know / Career / Family cards. */
export type SharedProfileResponse = {
	id: string;
	firstName: string | null;
	lastName: string | null;
	fullName: string;
	age: number | null;
	verified: boolean;
	location: string | null;
	occupationTitle: string | null;
	companyName: string | null;
	photoUrl: string | null;
	updatedAt: string;
	/** Nested profile fields for ProfileCareerEducationCard + ProfileFamilyCard. */
	profile: Record<string, unknown>;
};

@Injectable()
export class ShareProfileService {
	private readonly logger = new Logger(ShareProfileService.name);
	private readonly tokenLength = 10;
	private readonly tokenTtlMs = 1000 * 60 * 60 * 24 * 7;

	constructor(private readonly prisma: PrismaService) {}

	async createShareLink(
		profileId: string,
		actor: AuthenticatedUser,
	): Promise<{ slug: string; code: string; path: string; expiresAt: string }> {
		const profile = await this.prisma.profile.findUnique({
			where: { id: profileId },
			select: {
				id: true,
				verificationStatus: true,
				candidateFirstName: true,
				candidateLastName: true,
				candidateFullName: true,
				createdByUserId: true,
				candidateUserId: true,
				candidateUser: {
					select: {
						isActive: true,
						isBanned: true,
						settings: { select: { profileVisible: true } },
					},
				},
				createdByUser: {
					select: {
						isActive: true,
						isBanned: true,
						settings: { select: { profileVisible: true } },
					},
				},
			},
		});

		if (!profile) {
			throw new NotFoundException('Profile not found');
		}

		this.assertShareable(profile, actor);

		// Best-effort cleanup of expired rows (non-blocking for create).
		void this.prisma.profileShareLink
			.deleteMany({ where: { expiresAt: { lte: new Date() } } })
			.catch((err) => {
				this.logger.warn(`Share link cleanup skipped: ${String((err as Error)?.message || err)}`);
			});

		const slug = this.toSlug(
			formatPersonDisplayName(
				{
					firstName: profile.candidateFirstName,
					lastName: profile.candidateLastName,
					fullName: profile.candidateFullName,
				},
				'profile',
			),
		);
		const expiresAt = new Date(Date.now() + this.tokenTtlMs);

		for (let attempt = 0; attempt < 5; attempt += 1) {
			const code = this.generateCode(this.tokenLength);
			try {
				await this.prisma.profileShareLink.create({
					data: {
						code,
						profileId,
						slug,
						expiresAt,
					},
				});

				return {
					slug,
					code,
					path: `/share/profile/${slug}/${code}`,
					expiresAt: expiresAt.toISOString(),
				};
			} catch (err) {
				const isUnique =
					err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
				if (isUnique && attempt < 4) {
					continue;
				}
				const message = String((err as Error)?.message || err);
				this.logger.error(`Failed to create share link: ${message}`);
				if (isUnique && attempt >= 4) {
					break;
				}
				throw new ForbiddenException('Unable to create share link right now. Please try again.');
			}
		}

		throw new ForbiddenException('Unable to create share link right now. Please try again.');
	}

	async getPublicProfileByShortCode(slug: string, code: string): Promise<SharedProfileResponse> {
		const row = await this.prisma.profileShareLink.findFirst({
			where: {
				code,
				expiresAt: { gt: new Date() },
			},
			select: { profileId: true, slug: true },
		});

		if (!row) {
			throw new NotFoundException('Shared profile not found');
		}

		if (row.slug !== slug) {
			throw new NotFoundException('Shared profile not found');
		}

		// Valid short codes open the public card even when Discover-hidden.
		return this.getPublicProfile(row.profileId, { allowHidden: true });
	}

	async getPublicProfile(
		profileId: string,
		opts?: { allowHidden?: boolean },
	): Promise<SharedProfileResponse> {
		const profile = await this.prisma.profile.findUnique({
			where: { id: profileId },
			include: {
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
						isActive: true,
						isBanned: true,
						emailVerified: true,
						phoneVerified: true,
						settings: {
							select: { profileVisible: true, photoVisibility: true },
						},
					},
				},
				createdByUser: {
					select: {
						isActive: true,
						isBanned: true,
						emailVerified: true,
						phoneVerified: true,
						settings: {
							select: { profileVisible: true, photoVisibility: true },
						},
					},
				},
			},
		});

		if (!profile) {
			throw new NotFoundException('Shared profile not found');
		}

		const owner = profile.candidateUser || profile.createdByUser;
		const hideForVisibility =
			!opts?.allowHidden && owner?.settings?.profileVisible === false;
		if (
			!owner
			|| owner.isActive === false
			|| owner.isBanned === true
			|| hideForVisibility
			|| profile.verificationStatus === 'REJECTED'
		) {
			throw new NotFoundException('Shared profile not found');
		}

		const primaryPhoto =
			profile.photos.find((photo) => photo.isPrimary && cleanText(photo.url))?.url
			|| profile.photos.find((photo) => cleanText(photo.url))?.url
			|| null;

		const currentEmployment =
			profile.employments.find((e) => e.isCurrent)
			|| profile.employments[0]
			|| null;

		const profileCompletionScore = estimateProfileCompletionScore(profile);
		const verified = resolveIsFullyVerified({
			emailVerified: owner.emailVerified,
			phoneVerified: owner.phoneVerified || (profile as { candidatePhoneVerified?: boolean }).candidatePhoneVerified,
			verificationStatus: profile.verificationStatus,
			profileCompletionScore,
		});

		const sharedProfile = this.toSharedCardProfile(profile);

		return {
			id: profile.id,
			firstName: cleanText(profile.candidateFirstName),
			lastName: cleanText(profile.candidateLastName),
			fullName: formatPersonDisplayName(
				{
					firstName: profile.candidateFirstName,
					lastName: profile.candidateLastName,
					fullName: profile.candidateFullName,
				},
				'Wani Connect Member',
			),
			age: getAge(profile.candidateDateOfBirth),
			verified,
			location: this.formatSharedLocation(profile) || cleanText(profile.nativePlace),
			occupationTitle:
				cleanText(currentEmployment?.designation)
				|| cleanText(profile.occupation),
			companyName: cleanText(currentEmployment?.companyName),
			photoUrl: primaryPhoto,
			updatedAt: profile.updatedAt.toISOString(),
			profile: sharedProfile,
		};
	}

	/**
	 * Any signed-in member who can browse profiles may mint a 7-day family share link.
	 * Owners always can. Staff/admin always can.
	 */
	private assertShareable(
		profile: {
			verificationStatus: string;
			createdByUserId: string;
			candidateUserId: string | null;
			candidateUser: {
				isActive: boolean;
				isBanned: boolean;
				settings: { profileVisible: boolean } | null;
			} | null;
			createdByUser: {
				isActive: boolean;
				isBanned: boolean;
				settings: { profileVisible: boolean } | null;
			};
		},
		actor: AuthenticatedUser,
	): void {
		if (profile.verificationStatus === 'REJECTED') {
			throw new NotFoundException('Profile not found');
		}

		const privileged = actor.role === Role.ADMIN || actor.role === Role.STAFF;
		const isOwner =
			profile.createdByUserId === actor.userId
			|| profile.candidateUserId === actor.userId;
		const canBrowse =
			actor.role === Role.CANDIDATE
			|| actor.role === Role.CREATOR
			|| actor.role === Role.COMMUNITY_MANAGER;

		if (!privileged && !isOwner && !canBrowse) {
			throw new ForbiddenException('You cannot share this profile.');
		}

		// Owners may always mint a link (even if Discover-hidden). Short-code public
		// fetch uses allowHidden so the link stays live; ban / reject still block.
		if (isOwner || privileged) {
			const actorBannedOwner =
				(profile.candidateUserId === actor.userId && profile.candidateUser?.isBanned === true)
				|| (profile.createdByUserId === actor.userId && profile.createdByUser?.isBanned === true);
			if (actorBannedOwner) {
				throw new ForbiddenException('You cannot share this profile.');
			}
			return;
		}

		const owner = profile.candidateUser || profile.createdByUser;
		if (!owner || owner.isActive === false || owner.isBanned === true) {
			throw new NotFoundException('Profile not found');
		}
		if (owner.settings?.profileVisible === false) {
			throw new NotFoundException('Profile not found');
		}
	}

	/** Strip contact / prefs / extra photos — keep Know + Career + Family fields. */
	private toSharedCardProfile(profile: Record<string, any>): Record<string, unknown> {
		const pickEmployment = (e: Record<string, any>) => ({
			id: e.id,
			designation: e.designation,
			employerType: e.employerType,
			companyName: e.companyName,
			companyDomain: e.companyDomain,
			companyLogoUrl: e.companyLogoUrl,
			companyAddress: e.companyAddress,
			annualIncome: e.annualIncome,
			annualIncomeCurrency: e.annualIncomeCurrency,
			workCity: e.workCity,
			workCityOther: e.workCityOther,
			workState: e.workState,
			workStateOther: e.workStateOther,
			workCountry: e.workCountry,
			workCountryOther: e.workCountryOther,
			isCurrent: e.isCurrent,
			sortOrder: e.sortOrder,
		});

		const pickEducation = (e: Record<string, any>) => ({
			id: e.id,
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
			passingYear: e.passingYear,
			sortOrder: e.sortOrder,
		});

		const pickBusiness = (b: Record<string, any>) => ({
			id: b.id,
			businessName: b.businessName,
			businessAddress: b.businessAddress,
			businessType: b.businessType,
			businessTypeOther: b.businessTypeOther,
			businessNature: b.businessNature,
			annualTurnover: b.annualTurnover,
			annualTurnoverCurrency: b.annualTurnoverCurrency,
			employeeCount: b.employeeCount,
			isCurrent: b.isCurrent,
			sortOrder: b.sortOrder,
		});

		const pickIncome = (s: Record<string, any>) => ({
			id: s.id,
			source: s.source,
			sourceOther: s.sourceOther,
			amount: s.amount,
			amountCurrency: s.amountCurrency,
			sortOrder: s.sortOrder,
		});

		const pickSibling = (s: Record<string, any>) => ({
			id: s.id,
			type: s.type,
			name: s.name,
			occupation: s.occupation,
			city: s.city,
			// Public share cards must not expose family mobiles (DPDP minimization).
			mobile: null,
			isMarried: s.isMarried,
			spouseName: s.spouseName,
			isDeceased: s.isDeceased,
			sortOrder: s.sortOrder,
		});

		const pickRelative = (r: Record<string, any>) => ({
			id: r.id,
			category: r.category,
			customRelation: r.customRelation,
			name: r.name,
			city: r.city,
			mobile: null,
			isDeceased: r.isDeceased,
			sortOrder: r.sortOrder,
		});

		const pickAddress = (a: Record<string, any>) => ({
			id: a.id,
			label: a.label,
			// City/area only on public shares — omit street line & pincode.
			line1: null,
			city: a.city,
			pincode: null,
			sortOrder: a.sortOrder,
		});

		return {
			id: profile.id,
			candidateFirstName: profile.candidateFirstName,
			candidateLastName: profile.candidateLastName,
			candidateFullName: profile.candidateFullName,
			candidateDateOfBirth: profile.candidateDateOfBirth,
			candidateGender: profile.candidateGender,
			height: profile.height,
			bloodGroup: profile.bloodGroup,
			disability: profile.disability,
			disabilityOther: profile.disabilityOther,
			diet: profile.diet,
			exercise: profile.exercise,
			smoking: profile.smoking,
			drinking: profile.drinking,
			birthName: profile.birthName,
			birthTime: profile.birthTime,
			birthPlace: profile.birthPlace,
			gotra: profile.gotra,
			gotraOther: profile.gotraOther,
			kuldevi: profile.kuldevi,
			community: profile.community,
			motherTongue: profile.motherTongue,
			motherTongueOther: profile.motherTongueOther,
			occupation: profile.occupation,
			employmentStatus: profile.employmentStatus,
			workType: profile.workType,
			leaveDays: profile.leaveDays,
			leaveDaysCustom: profile.leaveDaysCustom,
			annualIncome: profile.annualIncome,
			annualIncomeCurrency: profile.annualIncomeCurrency,
			currentCity: profile.currentCity,
			currentCityOther: profile.currentCityOther,
			currentState: profile.currentState,
			currentStateOther: profile.currentStateOther,
			currentCountry: profile.currentCountry,
			currentCountryOther: profile.currentCountryOther,
			workCity: profile.workCity,
			workCityOther: profile.workCityOther,
			workState: profile.workState,
			workStateOther: profile.workStateOther,
			workCountry: profile.workCountry,
			workCountryOther: profile.workCountryOther,
			nativePlace: profile.nativePlace,
			familyType: profile.familyType,
			livesWithParents: profile.livesWithParents,
			fatherName: profile.fatherName,
			fatherOccupation: profile.fatherOccupation,
			fatherCity: profile.fatherCity,
			fatherMobile: profile.fatherMobile,
			fatherIsDeceased: profile.fatherIsDeceased,
			motherName: profile.motherName,
			motherOccupation: profile.motherOccupation,
			motherCity: profile.motherCity,
			motherMobile: profile.motherMobile,
			motherIsDeceased: profile.motherIsDeceased,
			paternalGrandName: profile.paternalGrandName,
			paternalGrandCity: profile.paternalGrandCity,
			paternalGrandMobile: profile.paternalGrandMobile,
			paternalGrandIsDeceased: profile.paternalGrandIsDeceased,
			maternalGrandName: profile.maternalGrandName,
			maternalGrandCity: profile.maternalGrandCity,
			maternalGrandMobile: profile.maternalGrandMobile,
			maternalGrandIsDeceased: profile.maternalGrandIsDeceased,
			educations: (profile.educations || []).map(pickEducation),
			employments: (profile.employments || []).map(pickEmployment),
			businesses: (profile.businesses || []).map(pickBusiness),
			incomeSources: (profile.incomeSources || []).map(pickIncome),
			siblings: (profile.siblings || []).map(pickSibling),
			relatives: (profile.relatives || []).map(pickRelative),
			addresses: (profile.addresses || []).map(pickAddress),
		};
	}

	private generateCode(length: number): string {
		const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
		let code = '';
		const bytes = randomBytes(length);
		for (let i = 0; i < length; i += 1) {
			code += alphabet[bytes[i] % alphabet.length];
		}
		return code;
	}

	private toSlug(value: string): string {
		return (
			value
				.toLowerCase()
				.trim()
				.replace(/[^a-z0-9\s-]/g, '')
				.replace(/\s+/g, '-')
				.replace(/-+/g, '-')
				.replace(/^-|-$/g, '') || 'profile'
		);
	}

	private formatSharedLocation(profile: {
		currentCity: string | null;
		currentCityOther: string | null;
		currentState: string | null;
		currentStateOther: string | null;
		currentCountry: string | null;
		currentCountryOther: string | null;
	}): string {
		const parts = [
			mapOtherValue(profile.currentCity, profile.currentCityOther),
			mapOtherValue(profile.currentState, profile.currentStateOther),
			mapOtherValue(profile.currentCountry, profile.currentCountryOther),
		].filter(Boolean) as string[];
		return parts.join(', ');
	}
}

function cleanText(value: string | null | undefined): string | null {
	if (!value) return null;
	const normalized = String(value).trim();
	return normalized.length > 0 ? normalized : null;
}

function mapOtherValue(
	value: string | null | undefined,
	other: string | null | undefined,
): string | null {
	const cleaned = cleanText(value);
	if (cleaned === 'Other') {
		return cleanText(other) || cleaned;
	}
	return cleaned;
}

function getAge(dateOfBirth: Date | null): number | null {
	if (!dateOfBirth) return null;
	const diffMs = Date.now() - dateOfBirth.getTime();
	if (diffMs < 0) return null;
	return Math.floor(diffMs / (1000 * 60 * 60 * 24 * 365.25));
}
