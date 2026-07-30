import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { randomBytes } from 'crypto';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { Role } from '../auth/roles.enum';
import { formatPersonDisplayName } from '../common/person-name.util';

type SharedProfileResponse = {
	id: string;
	fullName: string;
	firstName: string | null;
	lastName: string | null;
	title: string | null;
	age: number | null;
	gender: string | null;
	location: string | null;
	community: string | null;
	motherTongue: string | null;
	height: string | null;
	diet: string | null;
	occupation: string | null;
	education: string | null;
	about: string | null;
	hobbies: string[];
	photoUrl: string | null;
	updatedAt: string;
};

@Injectable()
export class ShareProfileService {
	constructor(private readonly prisma: PrismaService) {}

	private readonly tokenLength = 10;
	private readonly tokenTtlMs = 1000 * 60 * 60 * 24 * 7;
	private shortLinkTableEnsured = false;

	async createShareLink(
		profileId: string,
		actor: AuthenticatedUser,
	): Promise<{ slug: string; code: string; path: string }> {
		const privileged = actor.role === Role.ADMIN || actor.role === Role.STAFF;
		const profile = await this.prisma.profile.findFirst({
			where: {
				id: profileId,
				verificationStatus: 'APPROVED',
				...(privileged
					? {}
					: {
							OR: [
								{ createdByUserId: actor.userId },
								{ candidateUserId: actor.userId },
							],
					  }),
			},
			select: {
				candidateFirstName: true,
				candidateLastName: true,
				candidateFullName: true,
			},
		});

		if (!profile) {
			throw new NotFoundException('Profile not found');
		}

		await this.ensureShortLinkTable();

		const slug = this.toSlug(
			formatPersonDisplayName({
				firstName: profile.candidateFirstName,
				lastName: profile.candidateLastName,
				fullName: profile.candidateFullName,
			}, 'profile'),
		);
		const expiresAt = new Date(Date.now() + this.tokenTtlMs);

		for (let attempt = 0; attempt < 5; attempt += 1) {
			const code = this.generateCode(this.tokenLength);
			try {
				await this.prisma.$executeRawUnsafe(
					`INSERT INTO profile_share_links (code, profile_id, slug, expires_at) VALUES ($1, $2, $3, $4)`,
					code,
					profileId,
					slug,
					expiresAt,
				);

				return {
					slug,
					code,
					path: `/share/profile/${slug}/${code}`,
				};
			} catch (_) {
				// Retry on collision
			}
		}

		throw new NotFoundException('Unable to create share link');
	}

	async getPublicProfileByShortCode(slug: string, code: string): Promise<SharedProfileResponse> {
		await this.ensureShortLinkTable();
		const rows = await this.prisma.$queryRawUnsafe<Array<{ profile_id: string; slug: string }>>(
			`SELECT profile_id, slug FROM profile_share_links WHERE code = $1 AND expires_at > NOW() LIMIT 1`,
			code,
		);

		if (!rows?.length) {
			throw new NotFoundException('Shared profile not found');
		}

		if (rows[0].slug !== slug) {
			throw new NotFoundException('Shared profile not found');
		}

		const profileId = rows[0].profile_id;
		return this.getPublicProfile(profileId);
	}

	async getPublicProfile(profileId: string): Promise<SharedProfileResponse> {
		const profile = await this.prisma.profile.findUnique({
			where: { id: profileId },
			select: {
				id: true,
				verificationStatus: true,
				candidateFirstName: true,
				candidateLastName: true,
				candidateFullName: true,
				candidateTitle: true,
				candidateDateOfBirth: true,
				candidateGender: true,
				currentCity: true,
				currentCityOther: true,
				currentState: true,
				currentStateOther: true,
				currentCountry: true,
				currentCountryOther: true,
				nativePlace: true,
				community: true,
				motherTongue: true,
				motherTongueOther: true,
				height: true,
				diet: true,
				occupation: true,
				employments: {
					select: {
						designation: true,
						isCurrent: true,
						sortOrder: true,
					},
					orderBy: { sortOrder: 'asc' },
				},
				educations: {
					select: {
						degreeType: true,
						fieldOfStudy: true,
						collegeName: true,
						sortOrder: true,
					},
					orderBy: { sortOrder: 'asc' },
				},
				about: true,
				hobbies: true,
				photos: {
					select: {
						url: true,
						isPrimary: true,
						sortOrder: true,
					},
					orderBy: { sortOrder: 'asc' },
				},
				updatedAt: true,
				candidateUser: {
					select: {
						isActive: true,
						isBanned: true,
						settings: {
							select: { profileVisible: true, photoVisibility: true },
						},
					},
				},
				createdByUser: {
					select: {
						isActive: true,
						isBanned: true,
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
		const isHidden =
			profile.verificationStatus !== 'APPROVED'
			|| !owner.isActive
			|| owner.isBanned
			|| owner.settings?.profileVisible === false;
		if (isHidden) {
			throw new NotFoundException('Shared profile not found');
		}

		const currentEmployment =
			profile.employments.find((employment) => employment.isCurrent)?.designation ||
			profile.employments[0]?.designation ||
			null;

		const education = profile.educations[0]
			? [
					cleanText(profile.educations[0].degreeType),
					cleanText(profile.educations[0].fieldOfStudy),
					cleanText(profile.educations[0].collegeName),
			  ]
					.filter(Boolean)
					.join(' - ')
			: null;

		const primaryPhoto =
			(owner.settings?.photoVisibility === 'ALL'
				? profile.photos.find((photo) => photo.isPrimary && cleanText(photo.url))?.url
					|| profile.photos.find((photo) => cleanText(photo.url))?.url
				: null) ||
			null;

		return {
			id: profile.id,
			firstName: cleanText(profile.candidateFirstName),
			lastName: cleanText(profile.candidateLastName),
			fullName: formatPersonDisplayName({
				firstName: profile.candidateFirstName,
				lastName: profile.candidateLastName,
				fullName: profile.candidateFullName,
			}, 'Wani Connect Member'),
			title: null,
			age: getAge(profile.candidateDateOfBirth),
			gender: cleanText(profile.candidateGender),
			location: this.formatSharedLocation(profile) || cleanText(profile.nativePlace),
			community: cleanText(profile.community),
			motherTongue: mapOtherValue(profile.motherTongue, profile.motherTongueOther),
			height: cleanText(profile.height),
			diet: cleanText(profile.diet),
			occupation: cleanText(profile.occupation) || cleanText(currentEmployment),
			education: education,
			about: cleanText(profile.about),
			hobbies: (profile.hobbies || []).map(cleanText).filter(Boolean) as string[],
			photoUrl: primaryPhoto,
			updatedAt: profile.updatedAt.toISOString(),
		};
	}

	private async ensureShortLinkTable(): Promise<void> {
		if (this.shortLinkTableEnsured) {
			return;
		}

		await this.prisma.$executeRawUnsafe(`
			CREATE TABLE IF NOT EXISTS profile_share_links (
				code VARCHAR(10) PRIMARY KEY,
				profile_id TEXT NOT NULL,
				slug TEXT NOT NULL,
				expires_at TIMESTAMPTZ NOT NULL,
				created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
			)
		`);

		await this.prisma.$executeRawUnsafe(
			`CREATE INDEX IF NOT EXISTS idx_profile_share_links_expires_at ON profile_share_links (expires_at)`,
		);

		await this.prisma.$executeRawUnsafe(
			`DELETE FROM profile_share_links WHERE expires_at <= NOW()`,
		);

		this.shortLinkTableEnsured = true;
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
		return value
			.toLowerCase()
			.trim()
			.replace(/[^a-z0-9\s-]/g, '')
			.replace(/\s+/g, '-')
			.replace(/-+/g, '-')
			.replace(/^-|-$/g, '') || 'profile';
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
	if (!value) {
		return null;
	}

	const normalized = String(value).trim();
	return normalized.length > 0 ? normalized : null;
}

function mapOtherValue(value: string | null | undefined, other: string | null | undefined): string | null {
	const cleaned = cleanText(value);
	if (cleaned === 'Other') {
		return cleanText(other) || cleaned;
	}
	return cleaned;
}

function getAge(dateOfBirth: Date | null): number | null {
	if (!dateOfBirth) {
		return null;
	}

	const diffMs = Date.now() - dateOfBirth.getTime();
	if (diffMs < 0) {
		return null;
	}

	return Math.floor(diffMs / (1000 * 60 * 60 * 24 * 365.25));
}
