import {
	BadRequestException,
	Injectable,
	UnauthorizedException,
} from '@nestjs/common';
import {
	InviteDirection,
	InviteStatus,
	OtpPurpose,
	ProfileFor,
	Role,
	User,
	CrmReferralStatus,
} from '../prisma/client';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { randomBytes, randomInt, createHash } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { WhatsAppService } from '../whatsapp/whatsapp.service';
import { ReferralAttributionService } from '../referral/referral-attribution.service';
import { SignupCreatorDto } from './dto/signup-creator.dto';
import { SignupSelfDto } from './dto/signup-self.dto';
import { SignupVendorDto } from './dto/signup-vendor.dto';
import { resolvePersonNameParts } from '../common/person-name.util';
import { coercePhoneParts } from '../common/phone.util';
import { assertEligibleDob } from '../common/age.util';
import { isStaffBulkPasswordValid } from './staff-bulk-attestation.util';
import {
	hashOtpCode,
	LOGIN_TIMING_DUMMY_HASH,
	OTP_MAX_ATTEMPTS,
	otpCodesMatch,
	SIGNUP_PROOF_TTL,
	SIGNUP_PROOF_TTL_MS,
	SignupProofPayload,
} from './otp-security';
import {
	ACCESS_TOKEN_COOKIE_NAME,
	REFRESH_TOKEN_COOKIE_NAME,
	shouldIssueAuthCookie,
} from './auth-cookie';
import type { Request } from 'express';
import {
	AuthSessionService,
	type SessionRequestMeta,
} from './auth-session.service';
import { sessionMetaFromRequest } from './session-meta';

import { recordAffirmativeConsents } from '../common/consent.util';

const EMAIL_VERIFY_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const EMAIL_VERIFY_RESEND_COOLDOWN_MS = 60 * 1000;
const EMAIL_NOT_VERIFIED_MESSAGE =
	'Please verify your email before using email login or password reset. You can sign in with WhatsApp, or resend the verification link from Settings.';

function hashEmailVerificationToken(token: string): string {
	return createHash('sha256')
		.update(`wani-email-verify:${String(token || '').trim()}`)
		.digest('hex');
}
const GENERIC_LOGIN_OTP_MESSAGE =
	'If an eligible account exists, a one-time code has been sent.';
const GENERIC_INVALID_CREDENTIALS = 'Invalid credentials';

type LoginDto = {
	identifier: string;
	password: string;
	phoneCountryCode?: string;
};

type WhatsAppLoginSendDto = {
	phone: string;
	phoneCountryCode?: string;
};

type WhatsAppLoginVerifyDto = WhatsAppLoginSendDto & {
	code: string;
};

type EmailLoginSendDto = {
	email: string;
};

type EmailLoginVerifyDto = EmailLoginSendDto & {
	code: string;
};

type SendOtpDto = {
	phone?: string;
	phoneCountryCode?: string;
	phoneCountryIso?: string;
	email?: string;
	purpose?: 'EMAIL_VERIFY' | 'PHONE_VERIFY' | 'SIGNUP_VERIFY' | OtpPurpose;
};

type VerifyOtpDto = {
	phone?: string;
	phoneCountryCode?: string;
	phoneCountryIso?: string;
	email?: string;
	code: string;
	purpose?: 'EMAIL_VERIFY' | 'PHONE_VERIFY' | OtpPurpose;
};

type CreateStaffDto = {
	fullName: string;
	email?: string;
	phone?: string;
	password: string;
	adminNotes?: string;
};

type StaffBulkSignupItemResult = {
	index: number;
	status: 'created' | 'failed';
	role?: Role;
	candidateUserId?: string;
	creatorUserId?: string;
	profileId?: string;
	inviteToken?: string;
	inviteUrl?: string;
	error?: string;
};

type StaffBulkSignupItem = {
	profileFor: string;
	profileForOther?: string;
	name?: string;
	email?: string;
	phone?: string;
	gender?: string;
	dob?: string;
	password: string;
	creatorName?: string;
	creatorPhone?: string;
	creatorEmail?: string;
	creatorGender?: string;
	creatorRelation?: string;
};

const PROFILE_FOR_MAP: Record<string, ProfileFor> = {
	Self: ProfileFor.SELF,
	Son: ProfileFor.SON,
	Daughter: ProfileFor.DAUGHTER,
	Brother: ProfileFor.BROTHER,
	Sister: ProfileFor.SISTER,
	Other: ProfileFor.OTHER,
};

@Injectable()
export class AuthService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly jwtService: JwtService,
		private readonly emailService: EmailService,
		private readonly whatsAppService: WhatsAppService,
		private readonly authSessions: AuthSessionService,
		private readonly referralAttribution: ReferralAttributionService,
	) {}

	async signupSelf(dto: SignupSelfDto, options: {
		requireProofs?: boolean;
		attestedByStaff?: boolean;
		issueSession?: boolean;
		meta?: SessionRequestMeta;
		referralAttributionSource?: import('../prisma/client').ReferralAttributionSource;
		attributionActorUserId?: string;
	} = {}) {
		const attestedByStaff = options.attestedByStaff === true;
		const requireProofs = attestedByStaff ? false : options.requireProofs !== false;
		this.assertLegalConsent(dto, requireProofs);
		const email = this.normalizeOptionalEmail(dto.email);
		const phone = this.normalizePhone(dto.phone);
		const phoneCountryCode = this.normalizeCountryCode(dto.phoneCountryCode);
		const referredByManagerId = await this.resolveReferralManagerId(dto.referralSlug);

		await this.assertPreSignupVerifications(email || '', phone, phoneCountryCode, {
			phoneProof: dto.phoneProof,
			requireProofs,
		});

		await this.ensureUniqueUserIdentity(email, phone);

		const passwordHash = dto.password?.trim()
			? await bcrypt.hash(dto.password, 10)
			: null;
		const dob = this.parseOptionalDate(dto.dob);
		assertEligibleDob(dob, dto.gender);
		const candidateName = resolvePersonNameParts({
			firstName: dto.firstName,
			lastName: dto.lastName,
			fullName: dto.name,
			label: 'Candidate',
		});
		const emailVerified = false;
		const phoneVerified = attestedByStaff ? false : true;
		const verifiedAt = null;

		const result = await this.prisma.$transaction(async (tx) => {
			const user = await tx.user.create({
				data: {
					role: Role.CANDIDATE,
					firstName: candidateName.firstName,
					lastName: candidateName.lastName,
					fullName: candidateName.fullName,
					gender: dto.gender,
					dateOfBirth: dob,
					email: email || undefined,
					phone,
					phoneCountryCode,
					emailVerified,
					emailVerifiedAt: verifiedAt,
					phoneVerified,
					passwordHash: passwordHash ?? null,
					referredByManagerId,
					...(referredByManagerId
						? { crmStatus: CrmReferralStatus.NEW }
						: {}),
				},
			});

			const profile = await tx.profile.create({
				data: {
					createdByUserId: user.id,
					candidateUserId: user.id,
					profileFor: ProfileFor.SELF,
					candidateFirstName: candidateName.firstName,
					candidateLastName: candidateName.lastName,
					candidateFullName: candidateName.fullName,
					candidateEmail: email,
					candidatePhone: phone,
					candidatePhoneCountryCode: phoneCountryCode,
					candidateEmailVerified: emailVerified,
					candidatePhoneVerified: phoneVerified,
					candidateGender: dto.gender,
					candidateDateOfBirth: dob,
					isClaimed: true,
				},
			});

			await this.recordSignupConsents(tx, user.id, attestedByStaff ? 'staff-bulk' : 'signup');

			if (referredByManagerId && dto.referralSlug) {
				await this.referralAttribution.recordSignupAttribution(
					{
						userId: user.id,
						communityManagerId: referredByManagerId,
						referralSlug: dto.referralSlug,
						signupType: 'self',
						source: options.referralAttributionSource,
						actorUserId: options.attributionActorUserId,
					},
					tx,
				);
			}

			return { user, profile };
		});

		if (email && !attestedByStaff) {
			await this.issueAndSendEmailVerification(result.user.id).catch(() => undefined);
		}

		if (!attestedByStaff) {
			await this.sendCandidateWelcomeSafe({
				phone: result.user.phone,
				phoneCountryCode: result.user.phoneCountryCode,
				fullName: result.user.fullName || candidateName.fullName,
			});
		}

		return {
			user: this.safeUser(result.user),
			profileId: result.profile.id,
			...(options.issueSession === false
				? {}
				: await this.issueTokens(result.user, options.meta)),
		};
	}

	async signupVendor(dto: SignupVendorDto, meta: SessionRequestMeta = {}) {
		this.assertLegalConsent(dto, true);
		const email = this.normalizeOptionalEmail(dto.email);
		const phone = this.normalizePhone(dto.phone);
		const phoneCountryCode = this.normalizeCountryCode(dto.phoneCountryCode);

		await this.assertPreSignupVerifications(email || '', phone, phoneCountryCode, {
			phoneProof: dto.phoneProof,
			requireProofs: true,
		});
		await this.ensureUniqueUserIdentity(email, phone);

		if (dto.inviteToken) {
			const invite = await this.prisma.vendorInvite.findUnique({
				where: { token: dto.inviteToken },
			});
			if (!invite || invite.usedAt || invite.expiresAt < new Date()) {
				throw new BadRequestException('This business invite is invalid or expired.');
			}
		}

		const displayName = (dto.contactName || dto.brandName).trim();
		const user = await this.prisma.$transaction(async (tx) => {
			const created = await tx.user.create({
				data: {
					role: Role.VENDOR,
					fullName: displayName,
					firstName: displayName,
					email: email || undefined,
					phone,
					phoneCountryCode,
					phoneVerified: true,
					emailVerified: false,
				},
			});
			await tx.vendorProfile.create({
				data: {
					userId: created.id,
					brandName: dto.brandName.trim(),
					city: dto.city.trim(),
					category: dto.category,
					contactPhone: phone,
					status: 'DRAFT',
				},
			});
			await this.recordSignupConsents(tx, created.id, 'vendor-signup');
			if (dto.inviteToken) {
				await tx.vendorInvite.update({
					where: { token: dto.inviteToken },
					data: { usedAt: new Date() },
				});
			}
			return created;
		});

		return {
			user: this.safeUser(user),
			profileId: null,
			...(await this.issueTokens(user, meta)),
		};
	}

	async signupCreatorAttested(
		dto: SignupCreatorDto,
		options: {
			issueSession?: boolean;
			sendInviteWhatsApp?: boolean;
			sendInviteEmail?: boolean;
			referralAttributionSource?: import('../prisma/client').ReferralAttributionSource;
			attributionActorUserId?: string;
		} = {},
	) {
		const result = await this.createCreatorSignupWithInvite(dto, {
			attestedByStaff: true,
			enforceCandidateVerification: false,
			requireProofs: false,
			sendInviteWhatsApp: options.sendInviteWhatsApp,
			sendInviteEmail: options.sendInviteEmail ?? false,
			referralAttributionSource: options.referralAttributionSource,
			attributionActorUserId: options.attributionActorUserId,
		});

		return {
			user: this.safeUser(result.creator),
			profileId: result.profile.id,
			candidateUserId: result.profile.candidateUserId,
			inviteToken: result.invite.token,
			...(options.issueSession === false
				? {}
				: await this.issueTokens(result.creator)),
		};
	}

	async signupCreator(dto: SignupCreatorDto, meta: SessionRequestMeta = {}) {
		// The creator verifies only their own WhatsApp during signup. Candidate
		// ownership happens later through the WhatsApp invite flow.
		const result = await this.createCreatorSignupWithInvite(dto, {
			enforceCandidateVerification: false,
			sendInviteWhatsApp: true,
		});

		return {
			user: this.safeUser(result.creator),
			profileId: result.profile.id,
			inviteToken: result.invite.token,
			...(await this.issueTokens(result.creator, meta)),
		};
	}

	async login(dto: LoginDto, meta: SessionRequestMeta = {}) {
		const identifier = dto.identifier?.trim();
		if (!identifier || !dto.password) {
			throw new BadRequestException('Identifier and password are required');
		}

		const maybeEmail = identifier.includes('@')
			? this.normalizeEmail(identifier)
			: null;
		const phoneValues = maybeEmail ? [] : this.phoneLookupValues(identifier);
		const phoneCountryCode = dto.phoneCountryCode
			? this.normalizeCountryCode(dto.phoneCountryCode)
			: null;

		const user = await this.prisma.user.findFirst({
			where: {
				OR: [
					...(maybeEmail ? [{ email: maybeEmail }] : []),
					...(phoneValues.length
						? [{
								phone: { in: phoneValues },
								...(phoneCountryCode
									? {
											OR: [
												{ phoneCountryCode },
												{ phoneCountryCode: null },
											],
										}
									: {}),
							}]
						: []),
				],
			},
		});

		const eligible =
			Boolean(user)
			&& !user!.isBanned
			&& user!.isActive
			&& (user!.role === Role.CANDIDATE || user!.role === Role.CREATOR || user!.role === Role.VENDOR);

		const ok = await bcrypt.compare(
			dto.password,
			eligible && user?.passwordHash ? user.passwordHash : LOGIN_TIMING_DUMMY_HASH,
		);
		if (!eligible || !user?.passwordHash || !ok) {
			throw new UnauthorizedException(GENERIC_INVALID_CREDENTIALS);
		}

		// Email-identifier login requires a verified email (WhatsApp identifier does not).
		if (maybeEmail && !user!.emailVerified) {
			throw new UnauthorizedException(EMAIL_NOT_VERIFIED_MESSAGE);
		}

		// Heal legacy trunk-prefixed phone storage so later OTP login matches too.
		const healedPhone = this.normalizePhone(user!.phone || '');
		if (user!.phone && healedPhone && user!.phone !== healedPhone) {
			await this.prisma.user.update({
				where: { id: user!.id },
				data: {
					phone: healedPhone,
					phoneCountryCode: this.normalizeCountryCode(user!.phoneCountryCode),
				},
			}).catch(() => undefined);
			user!.phone = healedPhone;
		}

		const profileId = await this.findProfileIdForUser(user!.id, user!.role);

		return {
			user: this.safeUser(user!),
			profileId,
			...(await this.issueTokens(user!, meta)),
		};
	}

	async sendWhatsAppLoginOtp(dto: WhatsAppLoginSendDto) {
		const phone = this.normalizePhone(dto.phone);
		const phoneValues = this.phoneLookupValues(dto.phone);
		const phoneCountryCode = this.normalizeCountryCode(dto.phoneCountryCode);
		const toE164 = this.whatsAppService.buildE164(phoneCountryCode, phone);

		const user = await this.prisma.user.findFirst({
			where: {
				phone: { in: phoneValues },
				OR: [
					{ phoneCountryCode },
					{ phoneCountryCode: null },
				],
				isActive: true,
				isBanned: false,
				role: { in: [Role.CANDIDATE, Role.CREATOR, Role.VENDOR] },
			},
		});

		if (!user) {
			throw new BadRequestException(
				'No account found with this WhatsApp number. Create an account to continue.',
			);
		}

		const healedPhone = this.normalizePhone(user.phone || phone);
		if (user.phone !== healedPhone) {
			await this.prisma.user.update({
				where: { id: user.id },
				data: { phone: healedPhone, phoneCountryCode },
			}).catch(() => undefined);
			user.phone = healedPhone;
		}

		await this.assertOtpSendRateLimit({
			userId: user.id,
			purpose: OtpPurpose.LOGIN,
		});

		const code = this.generateOtpCode();
		const otpRecord = await this.prisma.otpCode.create({
			data: {
				userId: user.id,
				phone: healedPhone,
				phoneCountryCode,
				purpose: OtpPurpose.LOGIN,
				code: hashOtpCode(code),
				expiresAt: new Date(Date.now() + 10 * 60 * 1000),
			},
		});

		try {
			const sendResult = await this.whatsAppService.sendOtp({ toE164, code });
			return {
				success: true,
				message: 'WhatsApp OTP sent successfully.',
				...(sendResult.usedDevBypass ? { devOtp: code } : {}),
			};
		} catch (error) {
			await this.prisma.otpCode.deleteMany({ where: { id: otpRecord.id } });
			throw error;
		}
	}

	async verifyWhatsAppLoginOtp(dto: WhatsAppLoginVerifyDto, meta: SessionRequestMeta = {}) {
		const phoneValues = this.phoneLookupValues(dto.phone);
		const phoneCountryCode = this.normalizeCountryCode(dto.phoneCountryCode);
		const code = String(dto.code || '').replace(/\D/g, '');
		if (code.length !== 6) {
			throw new BadRequestException('Enter the 6-digit OTP');
		}

		const user = await this.prisma.user.findFirst({
			where: {
				phone: { in: phoneValues },
				OR: [
					{ phoneCountryCode },
					{ phoneCountryCode: null },
				],
				isActive: true,
				isBanned: false,
				role: { in: [Role.CANDIDATE, Role.CREATOR, Role.VENDOR] },
			},
		});
		if (!user) {
			throw new UnauthorizedException('Invalid or expired OTP');
		}

		const phone = this.normalizePhone(user.phone || dto.phone);

		await this.consumeOtpOrThrow({
			lookup: {
				userId: user.id,
				phone,
				phoneCountryCode,
				purpose: OtpPurpose.LOGIN,
			},
			code,
			invalidMessage: 'Invalid or expired OTP',
			asUnauthorized: true,
		});

		if (!user.phoneVerified || user.phone !== phone) {
			await this.markContactVerifiedFromOtp(user, {
				phone: true,
				phoneValue: phone,
				phoneCountryCode,
			});
		}

		const profileId = await this.findProfileIdForUser(user.id, user.role);
		return {
			user: this.safeUser({ ...user, phone, phoneCountryCode, phoneVerified: true }),
			profileId,
			...(await this.issueTokens(user, meta)),
		};
	}

	async sendEmailLoginOtp(dto: EmailLoginSendDto) {
		if (!dto.email?.trim() || !dto.email.includes('@')) {
			throw new BadRequestException('Enter a valid email address');
		}
		const email = this.normalizeEmail(dto.email);
		const user = await this.prisma.user.findFirst({
			where: {
				email,
				isActive: true,
				isBanned: false,
				role: { in: [Role.CANDIDATE, Role.CREATOR, Role.VENDOR] },
			},
		});

		// Keep this response generic so the endpoint cannot be used to enumerate accounts.
		if (!user) {
			return {
				success: true,
				message: GENERIC_LOGIN_OTP_MESSAGE,
			};
		}

		try {
			await this.assertOtpSendRateLimit({
				userId: user.id,
				purpose: OtpPurpose.LOGIN,
			});
		} catch {
			return {
				success: true,
				message: GENERIC_LOGIN_OTP_MESSAGE,
			};
		}

		const code = this.generateOtpCode();
		const otpRecord = await this.prisma.otpCode.create({
			data: {
				userId: user.id,
				email,
				purpose: OtpPurpose.LOGIN,
				code: hashOtpCode(code),
				expiresAt: new Date(Date.now() + 10 * 60 * 1000),
			},
		});

		try {
			await this.emailService.sendLoginOtpEmail(email, code);
			return { success: true, message: GENERIC_LOGIN_OTP_MESSAGE };
		} catch (error) {
			await this.prisma.otpCode.deleteMany({ where: { id: otpRecord.id } });
			throw error;
		}
	}

	async verifyEmailLoginOtp(dto: EmailLoginVerifyDto, meta: SessionRequestMeta = {}) {
		if (!dto.email?.trim() || !dto.email.includes('@')) {
			throw new BadRequestException('Enter a valid email address');
		}
		const email = this.normalizeEmail(dto.email);
		const code = String(dto.code || '').replace(/\D/g, '');
		if (code.length !== 6) {
			throw new BadRequestException('Enter the 6-digit OTP');
		}

		const user = await this.prisma.user.findFirst({
			where: {
				email,
				isActive: true,
				isBanned: false,
				role: { in: [Role.CANDIDATE, Role.CREATOR, Role.VENDOR] },
			},
		});
		if (!user) {
			throw new UnauthorizedException('Invalid or expired OTP');
		}

		await this.consumeOtpOrThrow({
			lookup: {
				userId: user.id,
				email,
				purpose: OtpPurpose.LOGIN,
			},
			code,
			invalidMessage: 'Invalid or expired OTP',
			asUnauthorized: true,
		});

		if (!user.emailVerified) {
			await this.markContactVerifiedFromOtp(user, { email: true });
			user.emailVerified = true;
			user.emailVerifiedAt = new Date();
		}

		const profileId = await this.findProfileIdForUser(user.id, user.role);
		return {
			user: this.safeUser(user),
			profileId,
			...(await this.issueTokens(user, meta)),
		};
	}

	async adminLogin(dto: LoginDto, meta: SessionRequestMeta = {}) {
		return this.loginWithExpectedRole(dto, Role.ADMIN, meta);
	}

	async staffLogin(dto: LoginDto, meta: SessionRequestMeta = {}) {
		return this.loginWithExpectedRole(dto, Role.STAFF, meta);
	}

	async communityManagerLogin(dto: LoginDto, meta: SessionRequestMeta = {}) {
		const identifier = dto.identifier?.trim();
		if (!identifier || !dto.password) {
			throw new BadRequestException('Identifier and password are required');
		}

		const maybeEmail = identifier.includes('@')
			? this.normalizeEmail(identifier)
			: null;
		const maybePhone = this.normalizePhone(identifier);

		const user = await this.prisma.user.findFirst({
			where: {
				OR: [
					...(maybeEmail ? [{ email: maybeEmail }] : []),
					{ phone: maybePhone },
				],
			},
		});

		const roleOk = Boolean(user)
			&& !user!.isBanned
			&& user!.isActive
			&& user!.role === Role.COMMUNITY_MANAGER;

		const ok = await bcrypt.compare(
			dto.password,
			roleOk && user?.passwordHash ? user.passwordHash : LOGIN_TIMING_DUMMY_HASH,
		);
		if (!roleOk || !user?.passwordHash || !ok) {
			throw new UnauthorizedException(GENERIC_INVALID_CREDENTIALS);
		}

		const ownsOrg = await this.prisma.communityManager.findUnique({
			where: { userId: user.id },
			select: { id: true, isActive: true },
		});
		const membership = ownsOrg
			? null
			: await this.prisma.communityOrgMember.findFirst({
					where: { userId: user.id, isActive: true },
					select: { id: true },
				});
		if (!ownsOrg && !membership) {
			throw new UnauthorizedException(GENERIC_INVALID_CREDENTIALS);
		}
		if (ownsOrg && !ownsOrg.isActive) {
			throw new UnauthorizedException(GENERIC_INVALID_CREDENTIALS);
		}

		return {
			user: this.safeUser(user),
			profileId: null,
			...(await this.issueTokens(user, meta)),
		};
	}

	private async loginWithExpectedRole(
		dto: LoginDto,
		expectedRole: Role,
		meta: SessionRequestMeta = {},
	) {
		const identifier = dto.identifier?.trim();
		if (!identifier || !dto.password) {
			throw new BadRequestException('Identifier and password are required');
		}

		const maybeEmail = identifier.includes('@')
			? this.normalizeEmail(identifier)
			: null;
		const maybePhone = this.normalizePhone(identifier);

		const user = await this.prisma.user.findFirst({
			where: {
				OR: [
					...(maybeEmail ? [{ email: maybeEmail }] : []),
					{ phone: maybePhone },
				],
			},
		});

		const eligible =
			Boolean(user)
			&& !user!.isBanned
			&& user!.isActive
			&& user!.role === expectedRole;

		const ok = await bcrypt.compare(
			dto.password,
			eligible && user?.passwordHash ? user.passwordHash : LOGIN_TIMING_DUMMY_HASH,
		);
		if (!eligible || !user?.passwordHash || !ok) {
			throw new UnauthorizedException(GENERIC_INVALID_CREDENTIALS);
		}

		const profileId = await this.findProfileIdForUser(user.id, user.role);
		return {
			user: this.safeUser(user),
			profileId,
			...(await this.issueTokens(user, meta)),
		};
	}

	async bulkSignupCreatorProfiles(
		items: StaffBulkSignupItem[],
	): Promise<{
		total: number;
		created: number;
		failed: number;
		results: StaffBulkSignupItemResult[];
	}> {
		if (!Array.isArray(items) || items.length === 0) {
			throw new BadRequestException('At least one signup item is required');
		}

		if (items.length > 10) {
			throw new BadRequestException('You can create up to 10 profiles per request');
		}

		const results: StaffBulkSignupItemResult[] = [];

		for (let index = 0; index < items.length; index += 1) {
			const item = items[index];
			try {
				if (item.profileFor === 'Self') {
					this.validateSelfBulkRow(item);
					const result = await this.signupSelf({
						name: item.name!,
						email: item.email!,
						phone: item.phone!,
						gender: item.gender,
						dob: item.dob,
						password: item.password,
						phoneProof: 'staff-bulk',
						legalConsentAccepted: true,
					}, {
						requireProofs: false,
						attestedByStaff: true,
						issueSession: false,
					});
					results.push({
						index,
						status: 'created',
						role: Role.CANDIDATE,
						candidateUserId: result.user.id,
						profileId: result.profileId,
					});
				} else {
					this.validateCreatorBulkRow(item);
					const result = await this.createCreatorSignupWithInvite(
						{
							creatorName: item.creatorName!,
							creatorPhone: item.creatorPhone!,
							creatorEmail: item.creatorEmail!,
							creatorGender: item.creatorGender,
							creatorRelation: item.creatorRelation,
							password: item.password,
							profileFor: item.profileFor,
							profileForOther: item.profileForOther,
							name: item.name?.trim() || 'Pending Candidate',
							phone: item.phone,
							email: item.email,
							gender: item.gender,
							dob: item.dob,
							phoneProof: 'staff-bulk',
							legalConsentAccepted: true,
						},
						{
							attestedByStaff: true,
							enforceCandidateVerification: false,
							requireProofs: false,
							sendInviteEmail: false,
							sendInviteWhatsApp: false,
						},
					);
					results.push({
						index,
						status: 'created',
						role: Role.CREATOR,
						creatorUserId: result.creator.id,
						profileId: result.profile.id,
						inviteToken: result.invite.token,
						inviteUrl: this.invitePublicUrl(
							result.profile.candidateFullName,
							result.creator.fullName,
							result.invite.token,
						),
					});
				}
			} catch (error) {
				const message = error instanceof Error ? error.message : 'Failed to create signup row';
				results.push({
					index,
					status: 'failed',
					error: message,
				});
			}
		}

		const created = results.filter((item) => item.status === 'created').length;
		const failed = results.length - created;

		return {
			total: items.length,
			created,
			failed,
			results,
		};
	}

	/**
	 * Returns the profileId most relevant to the logged-in user.
	 * - CANDIDATE: profile where they are the candidate (candidateUserId)
	 * - CREATOR:   most recently created profile where they are the creator (createdByUserId)
	 * - ADMIN/STAFF/COMMUNITY_MANAGER: no profile, returns null
	 */
	private async findProfileIdForUser(
		userId: string,
		role: Role,
	): Promise<string | null> {
		if (role === Role.CANDIDATE) {
			const profile = await this.prisma.profile.findFirst({
				where: { candidateUserId: userId },
				select: { id: true },
			});
			return profile?.id ?? null;
		}

		if (role === Role.CREATOR) {
			const profile = await this.prisma.profile.findFirst({
				where: { createdByUserId: userId },
				orderBy: { createdAt: 'desc' },
				select: { id: true },
			});
			return profile?.id ?? null;
		}

		// ADMIN, STAFF, COMMUNITY_MANAGER — no associated profile
		return null;
	}

	async sendOtp(dto: SendOtpDto): Promise<{
		success: true;
		message: string;
		devOtp?: string;
		emailDevOtp?: string;
		phoneDevOtp?: string;
	}> {
		if (!dto.phone && !dto.email) {
			throw new BadRequestException('phone or email is required');
		}

		// Dual-channel signup: one request sends both OTPs.
		if (dto.phone && dto.email) {
			const emailResult = await this.sendSingleChannelOtp({
				email: dto.email,
				purpose: 'EMAIL_VERIFY',
			});
			const phoneResult = await this.sendSingleChannelOtp({
				phone: dto.phone,
				phoneCountryCode: dto.phoneCountryCode,
				purpose: 'PHONE_VERIFY',
			});
			return {
				success: true,
				message: 'OTP sent',
				...(phoneResult.devOtp ? { phoneDevOtp: phoneResult.devOtp, devOtp: phoneResult.devOtp } : {}),
				...(emailResult.devOtp ? { emailDevOtp: emailResult.devOtp } : {}),
			};
		}

		return this.sendSingleChannelOtp(dto);
	}

	private async sendSingleChannelOtp(dto: SendOtpDto): Promise<{
		success: true;
		message: string;
		devOtp?: string;
	}> {
		const purposeRaw = dto.purpose || (dto.email ? 'EMAIL_VERIFY' : 'PHONE_VERIFY');
		if (
			purposeRaw !== 'EMAIL_VERIFY'
			&& purposeRaw !== 'PHONE_VERIFY'
			&& purposeRaw !== 'SIGNUP_VERIFY'
		) {
			throw new BadRequestException('Unsupported OTP purpose');
		}
		const purpose = dto.email
			? OtpPurpose.EMAIL_VERIFY
			: OtpPurpose.PHONE_VERIFY;

		const code = this.generateOtpCode();
		const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
		const codeHash = hashOtpCode(code);

		if (dto.email) {
			const email = this.normalizeEmail(dto.email);
			if (purpose !== OtpPurpose.EMAIL_VERIFY) {
				throw new BadRequestException('Email OTP requires EMAIL_VERIFY purpose');
			}
			await this.assertOtpSendRateLimit({ email, purpose });

			const otpRecord = await this.prisma.otpCode.create({
				data: { email, purpose, code: codeHash, expiresAt },
			});
			try {
				await this.emailService.sendOtpEmail(email, code);
			} catch (error) {
				await this.prisma.otpCode.deleteMany({ where: { id: otpRecord.id } });
				throw error;
			}
			return { success: true, message: 'OTP sent' };
		}

		if (!dto.phone) {
			throw new BadRequestException('phone or email is required');
		}

		const resolved = this.resolvePhoneForOtp(dto);
		const phone = resolved.phone;
		const phoneCountryCode = resolved.phoneCountryCode;
		if (purpose !== OtpPurpose.PHONE_VERIFY) {
			throw new BadRequestException('Phone OTP requires PHONE_VERIFY purpose');
		}
		const toE164 = this.whatsAppService.buildE164(
			phoneCountryCode,
			phone,
			resolved.phoneCountryIso,
		);
		await this.assertOtpSendRateLimit({ phone, phoneCountryCode, purpose });

		const otpRecord = await this.prisma.otpCode.create({
			data: { phone, phoneCountryCode, purpose, code: codeHash, expiresAt },
		});

		try {
			const sendResult = await this.whatsAppService.sendOtp({ toE164, code });
			return {
				success: true,
				message: sendResult.usedDevBypass
					? 'OTP generated (WhatsApp not ready — use Dev OTP)'
					: 'OTP sent via WhatsApp',
				...(sendResult.usedDevBypass ? { devOtp: code } : {}),
			};
		} catch (error) {
			await this.prisma.otpCode.deleteMany({ where: { id: otpRecord.id } });
			throw error;
		}
	}

	async verifyOtp(dto: VerifyOtpDto) {
		if (!dto.phone && !dto.email) {
			throw new BadRequestException('phone or email is required');
		}

		const resolvedPhone = dto.phone
			? this.resolvePhoneForOtp(dto)
			: null;
		const phone = resolvedPhone?.phone;
		const phoneCountryCode = resolvedPhone?.phoneCountryCode;
		const email = dto.email ? this.normalizeEmail(dto.email) : undefined;

		const purposeRaw = dto.purpose || (email ? 'EMAIL_VERIFY' : 'PHONE_VERIFY');
		if (purposeRaw !== 'EMAIL_VERIFY' && purposeRaw !== 'PHONE_VERIFY') {
			throw new BadRequestException('Unsupported OTP purpose');
		}
		const purpose = purposeRaw === 'EMAIL_VERIFY'
			? OtpPurpose.EMAIL_VERIFY
			: OtpPurpose.PHONE_VERIFY;

		const otp = await this.consumeOtpOrThrow({
			lookup: email
				? { email, purpose }
				: { phone, phoneCountryCode, purpose },
			code: dto.code,
			invalidMessage: 'Invalid or expired OTP',
		});

		const signupProof = await this.issueSignupProof({
			typ: email ? 'signup_email' : 'signup_phone',
			otpId: otp.id,
			email,
			phone,
			phoneCountryCode,
		});

		return {
			success: true,
			message: 'OTP verified',
			signupProof,
		};
	}

	/**
	 * Step 1 of forgot-password flow. Delivers a PASSWORD_RESET OTP through
	 * email or WhatsApp while keeping account lookup responses generic.
	 */
	async sendPasswordResetOtp(dto: {
		identifier: string;
		phoneCountryCode?: string;
		channel?: 'email' | 'whatsapp';
	}) {
		const identifier = dto.identifier?.trim();
		if (!identifier) {
			throw new BadRequestException('Email or phone number is required');
		}

		const channel = dto.channel
			|| (identifier.includes('@') ? 'email' : 'whatsapp');
		const email = channel === 'email'
			? this.normalizeEmail(identifier)
			: undefined;
		const phone = channel === 'whatsapp'
			? this.normalizePhone(identifier)
			: undefined;
		const phoneCountryCode = channel === 'whatsapp'
			? this.normalizeCountryCode(dto.phoneCountryCode)
			: undefined;

		if (channel === 'email' && (!email || !email.includes('@'))) {
			throw new BadRequestException('Please enter a valid email address');
		}
		if (channel === 'whatsapp' && !phone) {
			throw new BadRequestException('Please enter a valid phone number');
		}

		const user = await this.prisma.user.findFirst({
			where: channel === 'email'
				? { email }
				: { phone, phoneCountryCode },
		});
		const genericResponse = {
			success: true,
			message: 'If that account exists, a password reset OTP has been sent.',
		};

		if (!user || user.isBanned || !user.isActive) {
			return genericResponse;
		}

		if (channel === 'email' && !user.emailVerified) {
			return genericResponse;
		}

		try {
			await this.assertOtpSendRateLimit({
				userId: user.id,
				purpose: OtpPurpose.PASSWORD_RESET,
			});
		} catch {
			return genericResponse;
		}

		const code = this.generateOtpCode();
		const otpRecord = await this.prisma.otpCode.create({
			data: {
				userId: user.id,
				email,
				phone,
				phoneCountryCode,
				purpose: OtpPurpose.PASSWORD_RESET,
				code: hashOtpCode(code),
				expiresAt: new Date(Date.now() + 10 * 60 * 1000),
			},
		});

		try {
			if (channel === 'email') {
				await this.emailService.sendPasswordResetEmail(email!, code);
				return genericResponse;
			}

			const sendResult = await this.whatsAppService.sendOtp({
				toE164: this.whatsAppService.buildE164(phoneCountryCode!, phone!),
				code,
			});
			return {
				...genericResponse,
				...(sendResult.usedDevBypass ? { devOtp: code } : {}),
			};
		} catch (error) {
			await this.prisma.otpCode.deleteMany({ where: { id: otpRecord.id } });
			throw error;
		}
	}

	/**
	 * Step 2 of forgot-password flow (atomic verify + reset).
	 */
	async resetPassword(dto: {
		identifier: string;
		phoneCountryCode?: string;
		channel?: 'email' | 'whatsapp';
		code: string;
		newPassword: string;
	}) {
		const identifier = dto.identifier?.trim();
		const code = String(dto.code || '').replace(/\D/g, '');
		if (!identifier || code.length !== 6 || !dto.newPassword) {
			throw new BadRequestException('identifier, 6-digit code, and newPassword are required');
		}
		if (
			dto.newPassword.length < 8
			|| !/(?=(?:.*[A-Za-z]){6,})/.test(dto.newPassword)
			|| !/[0-9]/.test(dto.newPassword)
			|| !/[^a-zA-Z0-9]/.test(dto.newPassword)
		) {
			throw new BadRequestException(
				'Password must be at least 8 characters and include 6 letters, 1 number, and 1 special character.',
			);
		}

		const channel = dto.channel
			|| (identifier.includes('@') ? 'email' : 'whatsapp');
		const email = channel === 'email'
			? this.normalizeEmail(identifier)
			: undefined;
		const phone = channel === 'whatsapp'
			? this.normalizePhone(identifier)
			: undefined;
		const phoneCountryCode = channel === 'whatsapp'
			? this.normalizeCountryCode(dto.phoneCountryCode)
			: undefined;

		const user = await this.prisma.user.findFirst({
			where: channel === 'email'
				? { email }
				: { phone, phoneCountryCode },
		});
		if (!user || user.isBanned || !user.isActive) {
			throw new UnauthorizedException('Invalid or expired reset code');
		}

		await this.consumeOtpOrThrow({
			lookup: {
				userId: user.id,
				...(channel === 'email'
					? { email }
					: { phone, phoneCountryCode }),
				purpose: OtpPurpose.PASSWORD_RESET,
			},
			code,
			invalidMessage: 'Invalid or expired reset code',
			asUnauthorized: true,
		});

		const passwordHash = await bcrypt.hash(dto.newPassword, 10);
		const updated = await this.prisma.user.update({
			where: { id: user.id },
			data: {
				passwordHash,
				tokenVersion: { increment: 1 },
			},
		});
		await this.authSessions.revokeAllForUser(updated.id);

		return { success: true, message: 'Password reset successfully' };
	}

	async createStaffUser(dto: CreateStaffDto, _meta: SessionRequestMeta = {}) {
		if (!dto.email && !dto.phone) {
			throw new BadRequestException('Either email or phone is required');
		}

		const email = this.normalizeOptionalEmail(dto.email);
		const phone = this.normalizeOptionalPhone(dto.phone);

		await this.ensureUniqueUserIdentity(email, phone);

		const passwordHash = await bcrypt.hash(dto.password, 10);
		const notes = dto.adminNotes?.trim() || null;
		const user = await this.prisma.user.create({
			data: {
				role: Role.STAFF,
				fullName: dto.fullName,
				email,
				phone,
				passwordHash,
				adminNotes: notes,
			},
		});

		return {
			user: this.safeUser(user),
		};
	}

	private async createCreatorSignupWithInvite(
		dto: {
			creatorFirstName?: string;
			creatorLastName?: string;
			creatorName?: string;
			creatorPhone: string;
			creatorPhoneCountryCode?: string;
			creatorEmail?: string;
			creatorGender?: string;
			creatorRelation?: string;
			password?: string;
			profileFor: string;
			profileForOther?: string;
			firstName?: string;
			lastName?: string;
			name?: string;
			phone?: string;
			phoneCountryCode?: string;
			email?: string;
			gender?: string;
			dob?: string;
			emailProof?: string;
			phoneProof?: string;
			legalConsentAccepted?: boolean;
			legalConsentPolicyVersion?: string;
			referralSlug?: string;
		},
		options: {
			attestedByStaff?: boolean;
			enforceCandidateVerification?: boolean;
			requireProofs?: boolean;
			sendInviteEmail?: boolean;
			sendInviteWhatsApp?: boolean;
			referralAttributionSource?: import('../prisma/client').ReferralAttributionSource;
			attributionActorUserId?: string;
		} = {},
	) {
		const attestedByStaff = options.attestedByStaff === true;
		const requireProofs = attestedByStaff ? false : options.requireProofs !== false;
		this.assertLegalConsent(dto, requireProofs);
		if (dto.profileFor === 'Self') {
			throw new BadRequestException(
				'Self profile should use /auth/signup/self endpoint',
			);
		}

		const creatorEmail = this.normalizeOptionalEmail(dto.creatorEmail);
		const creatorPhone = this.normalizePhone(dto.creatorPhone);
		const creatorPhoneCountryCode = this.normalizeCountryCode(dto.creatorPhoneCountryCode);
		const referredByManagerId = await this.resolveReferralManagerId(dto.referralSlug);

		await this.assertPreSignupVerifications(
			creatorEmail || '',
			creatorPhone,
			creatorPhoneCountryCode,
			{
				phoneProof: dto.phoneProof,
				requireProofs,
			},
		);

		await this.ensureUniqueUserIdentity(creatorEmail, creatorPhone);

		const candidateEmail = this.normalizeOptionalEmail(dto.email);
		const candidatePhone = this.normalizeOptionalPhone(dto.phone);
		const candidatePhoneCountryCode = dto.phone
			? this.normalizeCountryCode(dto.phoneCountryCode)
			: null;

		if (!candidatePhone && !attestedByStaff) {
			throw new BadRequestException(
				'Candidate WhatsApp number is required for the invite.',
			);
		}

		// Block inviting a candidate contact that already belongs to a login user.
		if (candidateEmail || candidatePhone) {
			const existingCandidate = await this.prisma.user.findFirst({
				where: {
					OR: [
						...(candidateEmail ? [{ email: candidateEmail }] : []),
						...(candidatePhone ? [{ phone: candidatePhone }] : []),
					],
				},
			});
			if (existingCandidate) {
				throw new BadRequestException(
					'This WhatsApp number already has an account. Ask them to sign in, or use a different number for the invite.',
				);
			}
		}

		const enforceCandidateVerification = options.enforceCandidateVerification !== false;
		if (enforceCandidateVerification) {
			if (!candidatePhone || !candidatePhoneCountryCode) {
				throw new BadRequestException(
					'Candidate phone is required and must be verified',
				);
			}
			await this.assertPreSignupVerifications(
				candidateEmail || '',
				candidatePhone,
				candidatePhoneCountryCode,
			);
		}
		this.ensureDistinctCreatorAndCandidateIdentity({
			creatorEmail,
			creatorPhone,
			candidateEmail,
			candidatePhone,
		});
		const candidateDob = this.parseOptionalDate(dto.dob);
		assertEligibleDob(candidateDob, dto.gender);

		const passwordHash = dto.password?.trim()
			? await bcrypt.hash(dto.password, 10)
			: null;
		const profileFor = PROFILE_FOR_MAP[dto.profileFor] || ProfileFor.OTHER;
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

		const creatorEmailVerified = false;
		const creatorVerifiedAt = null;
		const candidateEmailVerified = false;
		const candidatePhoneVerified = attestedByStaff
			? false
			: enforceCandidateVerification;

		const result = await this.prisma.$transaction(async (tx) => {
			const creator = await tx.user.create({
				data: {
					role: Role.CREATOR,
					firstName: creatorName.firstName,
					lastName: creatorName.lastName,
					fullName: creatorName.fullName,
					gender: dto.creatorGender,
					email: creatorEmail || undefined,
					phone: creatorPhone,
					phoneCountryCode: creatorPhoneCountryCode,
					emailVerified: creatorEmailVerified,
					emailVerifiedAt: creatorVerifiedAt,
					phoneVerified: attestedByStaff ? false : true,
					passwordHash: passwordHash ?? null,
					referredByManagerId,
					...(referredByManagerId
						? { crmStatus: CrmReferralStatus.NEW }
						: {}),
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
					candidateEmail,
					candidatePhone,
					candidatePhoneCountryCode,
					candidateEmailVerified,
					candidatePhoneVerified,
					candidateGender: dto.gender,
					candidateDateOfBirth: candidateDob,
					isClaimed: false,
				},
			});

			const invite = await tx.profileInvite.create({
				data: {
					senderId: creator.id,
					profileId: profile.id,
					direction: InviteDirection.TO_CANDIDATE,
					status: InviteStatus.PENDING,
					invitePhone: candidatePhone,
					inviteEmail: candidateEmail,
					expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
					lastSentAt: null,
				},
			});

			await this.recordSignupConsents(tx, creator.id, attestedByStaff ? 'staff-bulk' : 'signup');

			if (referredByManagerId && dto.referralSlug) {
				await this.referralAttribution.recordSignupAttribution(
					{
						userId: creator.id,
						communityManagerId: referredByManagerId,
						referralSlug: dto.referralSlug,
						signupType: 'creator',
						source: options.referralAttributionSource,
						actorUserId: options.attributionActorUserId,
					},
					tx,
				);
			}

			return { creator, profile, invite };
		});

		if (options.sendInviteWhatsApp === true && result.invite.invitePhone) {
			try {
				const inviteSlug = this.buildInviteSlug(
					result.profile.candidateFullName,
					result.creator.fullName,
				);
				const invitePath = `${inviteSlug}?t=${encodeURIComponent(result.invite.token)}`;
				const firstName = String(result.profile.candidateFullName || '')
					.trim()
					.split(/\s+/)[0] || 'there';
				const relation = String(dto.creatorRelation || '').trim();
				const creatorLabel = relation && relation !== 'Other'
					? `${result.creator.fullName || 'A family member'} (${relation})`
					: (result.creator.fullName || 'A family member');
				const toE164 = this.whatsAppService.buildE164(
					result.profile.candidatePhoneCountryCode || '91',
					result.invite.invitePhone,
				);
				await this.whatsAppService.sendCandidateProfileInvite({
					toE164,
					candidateName: firstName,
					creatorName: creatorLabel,
					invitePath,
				});
				await this.prisma.profileInvite.update({
					where: { id: result.invite.id },
					data: { lastSentAt: new Date() },
				});
			} catch (err) {
				// Account is already created — creator can resend from Home.
				console.error('WhatsApp invite send failed after creator signup', err);
			}
		} else if (!attestedByStaff && options.sendInviteEmail !== false && result.invite.inviteEmail) {
			const frontendBaseUrl =
				process.env.FRONTEND_BASE_URL ||
				process.env.FRONTEND_URL ||
				'http://localhost:3000';
			const inviteSlug = this.buildInviteSlug(
				result.profile.candidateFullName,
				result.creator.fullName,
			);
			const inviteUrl = `${frontendBaseUrl}/invite/${inviteSlug}?t=${encodeURIComponent(result.invite.token)}`;

			await this.emailService.sendCandidateInviteEmail({
				to: result.invite.inviteEmail,
				inviteUrl,
				candidateName: result.profile.candidateFullName,
				creatorName: result.creator.fullName,
				expiresAt: result.invite.expiresAt,
			});
			await this.prisma.profileInvite.update({
				where: { id: result.invite.id },
				data: { lastSentAt: new Date() },
			});
		}

		if (result.creator.email && !attestedByStaff) {
			await this.issueAndSendEmailVerification(result.creator.id).catch(() => undefined);
		}

		if (!attestedByStaff) {
			await this.sendCreatorWelcomeSafe({
				phone: result.creator.phone,
				phoneCountryCode: result.creator.phoneCountryCode,
				fullName: result.creator.fullName,
				candidateFullName: result.profile.candidateFullName,
			});
		}

		return result;
	}

	private validateSelfBulkRow(item: StaffBulkSignupItem): void {
		if (!item.name?.trim() && !(item as { firstName?: string }).firstName?.trim()) {
			throw new BadRequestException('Candidate name is required for Self flow');
		}
		if (!item.phone?.trim()) {
			throw new BadRequestException('Candidate phone is required for Self flow');
		}
		if (!isStaffBulkPasswordValid(item.password)) {
			throw new BadRequestException('Password must be at least 8 characters.');
		}
	}

	private validateCreatorBulkRow(item: StaffBulkSignupItem): void {
		if (!item.creatorName?.trim() && !(item as { creatorFirstName?: string }).creatorFirstName?.trim()) {
			throw new BadRequestException('Creator name is required for creator flow');
		}
		if (!item.creatorPhone?.trim()) {
			throw new BadRequestException('Creator phone is required for creator flow');
		}
		if (!item.creatorRelation?.trim()) {
			throw new BadRequestException('Creator relation is required for creator flow');
		}
		this.ensureDistinctCreatorAndCandidateIdentity({
			creatorEmail: this.normalizeOptionalEmail(item.creatorEmail),
			creatorPhone: this.normalizeOptionalPhone(item.creatorPhone),
			candidateEmail: this.normalizeOptionalEmail(item.email),
			candidatePhone: this.normalizeOptionalPhone(item.phone),
		});
		if (item.profileFor === 'Other' && !item.profileForOther?.trim()) {
			throw new BadRequestException('Profile relation details are required for Other');
		}
		if (!isStaffBulkPasswordValid(item.password)) {
			throw new BadRequestException('Password must be at least 8 characters.');
		}
	}

	private async issueTokens(user: User, meta: SessionRequestMeta = {}) {
		return this.authSessions.issueSessionTokens(this.jwtService, user, meta);
	}

	async refreshSession(req: Request) {
		if (!shouldIssueAuthCookie()) {
			throw new UnauthorizedException('Refresh is not available.');
		}
		const raw = req.cookies?.[REFRESH_TOKEN_COOKIE_NAME];
		if (typeof raw !== 'string' || !raw.trim()) {
			throw new UnauthorizedException('Session expired. Please sign in again.');
		}

		let payload: { sub?: string; typ?: string; tv?: number; sid?: string };
		try {
			payload = await this.jwtService.verifyAsync(raw, {
				secret: process.env.JWT_SECRET,
			});
		} catch {
			throw new UnauthorizedException('Session expired. Please sign in again.');
		}

		if (payload?.typ !== 'refresh' || !payload.sub) {
			throw new UnauthorizedException('Session expired. Please sign in again.');
		}

		const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
		if (!user || user.isBanned || !user.isActive) {
			throw new UnauthorizedException('Session invalid. Please sign in again.');
		}
		if (Number(payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
			throw new UnauthorizedException('Session expired. Please sign in again.');
		}

		const meta = sessionMetaFromRequest(req);
		if (payload.sid) {
			return {
				...(await this.authSessions.rotateSessionTokens(
					this.jwtService,
					user,
					payload.sid,
					raw,
					meta,
				)),
				user: this.safeUser(user),
			};
		}

		// Legacy refresh JWTs without sid — mint a new tracked session.
		return {
			...(await this.issueTokens(user, meta)),
			user: this.safeUser(user),
		};
	}

	async logoutCurrentSession(req: Request): Promise<{ ok: true }> {
		const candidates = [
			req.cookies?.[ACCESS_TOKEN_COOKIE_NAME],
			req.cookies?.[REFRESH_TOKEN_COOKIE_NAME],
			typeof req.headers.authorization === 'string'
				&& req.headers.authorization.toLowerCase().startsWith('bearer ')
				? req.headers.authorization.slice(7).trim()
				: null,
		];
		for (const raw of candidates) {
			if (typeof raw !== 'string' || !raw.trim()) continue;
			try {
				const payload = await this.jwtService.verifyAsync(raw, {
					secret: process.env.JWT_SECRET,
					ignoreExpiration: true,
				});
				if (payload?.sid && payload?.sub) {
					await this.authSessions.revokeSession(String(payload.sub), String(payload.sid)).catch(() => undefined);
					break;
				}
			} catch {
				// try next candidate
			}
		}
		return { ok: true };
	}

	async listSessions(actorUserId: string, currentSessionId?: string | null) {
		return this.authSessions.listSessions(actorUserId, currentSessionId);
	}

	async revokeSession(actorUserId: string, sessionId: string) {
		await this.authSessions.revokeSession(actorUserId, sessionId);
		return { ok: true };
	}

	async revokeOtherSessions(actorUserId: string, currentSessionId?: string | null) {
		const revoked = await this.authSessions.revokeAllForUser(
			actorUserId,
			currentSessionId || null,
		);
		return { ok: true, revoked };
	}

	private async ensureUniqueUserIdentity(
		email?: string | null,
		phone?: string | null,
	): Promise<void> {
		if (!email && !phone) {
			throw new BadRequestException('Either email or phone is required');
		}

		const exists = await this.prisma.user.findFirst({
			where: {
				OR: [
					...(email ? [{ email }] : []),
					...(phone ? [{ phone }] : []),
				],
			},
		});

		if (exists) {
			throw new BadRequestException('User with email/phone already exists');
		}
	}

	/**
	 * Public availability check — rejects taken email/phone (rate-limited).
	 * Response shape stays useful for signup UX; abuse mitigated via throttle.
	 */
	async checkSignupContactAvailability(dto: {
		email?: string;
		phone?: string;
		phoneCountryCode?: string;
		emailProof?: string;
		phoneProof?: string;
	}) {
		const email = this.normalizeOptionalEmail(dto.email);
		const phone = dto.phone ? String(dto.phone).replace(/\D/g, '') : '';
		if (!email && !phone) {
			throw new BadRequestException('Email or WhatsApp number is required.');
		}

		const exists = await this.prisma.user.findFirst({
			where: {
				OR: [
					...(email ? [{ email }] : []),
					...(phone ? [{ phone }] : []),
				],
			},
			select: { id: true },
		});

		if (exists) {
			return {
				available: false,
				message:
					'This email or WhatsApp number already belongs to an account. Ask them to sign in, or use different contact details.',
			};
		}

		return { available: true };
	}

	private ensureDistinctCreatorAndCandidateIdentity(args: {
		creatorEmail?: string | null;
		creatorPhone?: string | null;
		candidateEmail?: string | null;
		candidatePhone?: string | null;
	}): void {
		if (
			args.creatorEmail &&
			args.candidateEmail &&
			args.creatorEmail === args.candidateEmail
		) {
			throw new BadRequestException(
				'Creator and candidate email addresses must be different',
			);
		}

		if (
			args.creatorPhone &&
			args.candidatePhone &&
			args.creatorPhone === args.candidatePhone
		) {
			throw new BadRequestException(
				'Creator and candidate phone numbers must be different',
			);
		}
	}

	private normalizeEmail(value: string): string {
		return value.trim().toLowerCase();
	}

	private normalizeOptionalEmail(value?: string | null): string | null {
		if (!value) {
			return null;
		}
		return this.normalizeEmail(value);
	}

	private normalizePhone(value: string): string {
		const digits = String(value || '').replace(/\D/g, '');
		// National numbers must not keep a trunk prefix (e.g. India 07620… → 7620…).
		return digits.replace(/^0+/, '') || digits;
	}

	/** Phone values to try when looking up a login user (supports legacy trunk-prefixed rows). */
	private phoneLookupValues(value: string): string[] {
		const digits = String(value || '').replace(/\D/g, '');
		if (!digits) return [];
		const normalized = digits.replace(/^0+/, '') || digits;
		const values = new Set<string>([digits, normalized]);
		if (normalized.length === 10) {
			values.add(`0${normalized}`);
		}
		if (normalized.length > 10) {
			values.add(normalized.slice(-10));
			values.add(`0${normalized.slice(-10)}`);
		}
		return [...values];
	}

	private normalizeCountryCode(value?: string | null): string {
		const digits = (value || '91').replace(/\D/g, '');
		return digits || '91';
	}

	private resolvePhoneForOtp(input: {
		phone?: string;
		phoneCountryCode?: string;
		phoneCountryIso?: string | null;
	}) {
		const phoneCountryCode = this.normalizeCountryCode(input.phoneCountryCode);
		const coerced = coercePhoneParts(
			phoneCountryCode,
			input.phone || '',
			input.phoneCountryIso,
		);
		return {
			phone: coerced.national,
			phoneCountryCode: coerced.countryCode,
			phoneCountryIso: coerced.iso,
		};
	}

	private async resolveReferralManagerId(referralSlug?: string): Promise<string | undefined> {
		const slug = String(referralSlug || '').trim().toLowerCase();
		if (!slug) return undefined;
		const manager = await this.prisma.communityManager.findUnique({
			where: { slug },
			select: { id: true, isActive: true },
		});
		if (!manager || !manager.isActive) {
			throw new BadRequestException('Invalid referral link');
		}
		return manager.id;
	}

	private slugifyNamePart(value?: string | null): string {
		const cleaned = (value || '')
			.trim()
			.toLowerCase()
			.replace(/[^a-z0-9\s-]/g, ' ')
			.replace(/\s+/g, ' ')
			.trim();

		if (!cleaned) {
			return 'user';
		}

		return cleaned.split(' ').slice(0, 2).join('-');
	}

	private frontendOrigin(): string {
		return (
			process.env.FRONTEND_BASE_URL
			|| process.env.FRONTEND_URL
			|| process.env.CLIENT_URL
			|| 'http://localhost:3000'
		).replace(/\/$/, '');
	}

	private invitePublicUrl(
		candidateName?: string | null,
		creatorName?: string | null,
		token?: string,
	): string {
		const slug = this.buildInviteSlug(candidateName, creatorName);
		return `${this.frontendOrigin()}/invite/${slug}?t=${encodeURIComponent(token || '')}`;
	}

	private buildInviteSlug(candidateName?: string | null, creatorName?: string | null): string {
		const candidate = this.slugifyNamePart(candidateName);
		const creator = this.slugifyNamePart(creatorName);
		return `${candidate}-by-${creator}`;
	}

	private welcomeFirstName(fullName?: string | null): string {
		return String(fullName || '').trim().split(/\s+/)[0] || 'there';
	}

	/** Fire-and-forget: never block signup if WhatsApp welcome fails. */
	private async sendCandidateWelcomeSafe(input: {
		phone?: string | null;
		phoneCountryCode?: string | null;
		fullName?: string | null;
	}) {
		const phone = String(input.phone || '').replace(/\D/g, '');
		if (!phone) return;
		try {
			const toE164 = this.whatsAppService.buildE164(
				input.phoneCountryCode || '91',
				phone,
			);
			await this.whatsAppService.sendCandidateWelcome({
				toE164,
				firstName: this.welcomeFirstName(input.fullName),
				appPath: 'home',
			});
		} catch (err) {
			console.error('WhatsApp candidate welcome send failed after signup', err);
		}
	}

	/** Fire-and-forget: never block creator signup if WhatsApp welcome fails. */
	private async sendCreatorWelcomeSafe(input: {
		phone?: string | null;
		phoneCountryCode?: string | null;
		fullName?: string | null;
		candidateFullName?: string | null;
	}) {
		const phone = String(input.phone || '').replace(/\D/g, '');
		if (!phone) return;
		try {
			const toE164 = this.whatsAppService.buildE164(
				input.phoneCountryCode || '91',
				phone,
			);
			await this.whatsAppService.sendCreatorWelcome({
				toE164,
				firstName: this.welcomeFirstName(input.fullName),
				candidateName: this.welcomeFirstName(input.candidateFullName),
				appPath: 'home',
			});
		} catch (err) {
			console.error('WhatsApp creator welcome send failed after signup', err);
		}
	}

	private normalizeOptionalPhone(value?: string | null): string | null {
		if (!value) {
			return null;
		}
		return this.normalizePhone(value);
	}

	private parseOptionalDate(value?: string): Date | null {
		if (!value) {
			return null;
		}
		const parsed = new Date(value);
		if (Number.isNaN(parsed.getTime())) {
			throw new BadRequestException('Invalid date format');
		}
		return parsed;
	}

	/** Record DPDP-aligned purpose consents at account creation (policy versioned). */
	private async recordSignupConsents(tx: any, userId: string, source = 'signup') {
		await recordAffirmativeConsents(tx, userId, source);
	}

	/** First successful login OTP is what marks staff-created contacts verified. */
	private async markContactVerifiedFromOtp(
		user: User,
		patch: {
			phone?: boolean;
			phoneValue?: string;
			phoneCountryCode?: string | null;
			email?: boolean;
		},
	) {
		const now = new Date();
		const userData: {
			phoneVerified?: boolean;
			phone?: string;
			phoneCountryCode?: string;
			emailVerified?: boolean;
			emailVerifiedAt?: Date;
		} = {};
		const profileData: {
			candidatePhoneVerified?: boolean;
			candidateEmailVerified?: boolean;
		} = {};

		if (patch.phone) {
			userData.phoneVerified = true;
			if (patch.phoneValue) userData.phone = patch.phoneValue;
			if (patch.phoneCountryCode) userData.phoneCountryCode = patch.phoneCountryCode;
			if (user.role === Role.CANDIDATE) {
				profileData.candidatePhoneVerified = true;
			}
		}
		if (patch.email) {
			userData.emailVerified = true;
			userData.emailVerifiedAt = now;
			if (user.role === Role.CANDIDATE) {
				profileData.candidateEmailVerified = true;
			}
		}

		if (Object.keys(userData).length) {
			await this.prisma.user.update({
				where: { id: user.id },
				data: userData,
			});
		}
		if (Object.keys(profileData).length) {
			await this.prisma.profile.updateMany({
				where: { candidateUserId: user.id },
				data: profileData,
			});
		}
	}

	/** Public signup/invite must send legalConsentAccepted=true from the unticked checkbox. */
	private assertLegalConsent(
		dto: { legalConsentAccepted?: boolean },
		required = true,
	) {
		if (!required) return;
		if (dto?.legalConsentAccepted !== true) {
			throw new BadRequestException(
				'You must accept the Privacy Policy, Terms, and Usage Policy to continue.',
			);
		}
	}

	private generateOtpCode(): string {
		return String(randomInt(100000, 1000000));
	}

	private async assertOtpSendRateLimit(where: {
		email?: string;
		phone?: string;
		phoneCountryCode?: string;
		userId?: string;
		purpose?: OtpPurpose;
	}) {
		const since = new Date(Date.now() - 10 * 60 * 1000);
		const count = await this.prisma.otpCode.count({
			where: {
				...where,
				createdAt: { gte: since },
			},
		});

		if (count >= 3) {
			throw new BadRequestException(
				'Too many OTP requests. Please try again in a few minutes.',
			);
		}
	}

	/**
	 * Public entry for referral / community signup — consumes a WhatsApp signup proof
	 * issued by POST /auth/otp/verify (purpose PHONE_VERIFY).
	 */
	async assertSignupPhoneProof(input: {
		phone: string;
		phoneCountryCode?: string;
		phoneProof?: string;
	}) {
		const phone = this.normalizePhone(input.phone);
		const phoneCountryCode = this.normalizeCountryCode(input.phoneCountryCode);
		await this.assertPreSignupVerifications('', phone, phoneCountryCode, {
			phoneProof: input.phoneProof,
			requireProofs: true,
		});
	}

	private async assertPreSignupVerifications(
		email: string,
		phone: string,
		phoneCountryCode: string,
		options: {
			phoneProof?: string;
			requireProofs?: boolean;
		} = {},
	) {
		if (options.requireProofs === false) {
			return;
		}

		if (!options.phoneProof) {
			throw new BadRequestException(
				'Please verify your WhatsApp number before creating an account.',
			);
		}

		await this.consumeSignupProof(options.phoneProof, {
			typ: 'signup_phone',
			phone,
			phoneCountryCode,
		});
	}

	private async issueSignupProof(payload: SignupProofPayload): Promise<string> {
		return this.jwtService.signAsync(
			{
				typ: payload.typ,
				otpId: payload.otpId,
				email: payload.email,
				phone: payload.phone,
				phoneCountryCode: payload.phoneCountryCode,
			},
			{ expiresIn: SIGNUP_PROOF_TTL },
		);
	}

	private async isValidUnconsumedSignupProof(
		token: string,
		expected: {
			typ: 'signup_email' | 'signup_phone';
			email?: string;
			phone?: string;
			phoneCountryCode?: string;
		},
	): Promise<boolean> {
		try {
			const payload = await this.jwtService.verifyAsync<SignupProofPayload>(token);
			if (payload.typ !== expected.typ) return false;
			if (expected.email && payload.email !== expected.email) return false;
			if (expected.phone && payload.phone !== expected.phone) return false;
			if (
				expected.phoneCountryCode
				&& payload.phoneCountryCode !== expected.phoneCountryCode
			) {
				return false;
			}
			const otp = await this.prisma.otpCode.findUnique({
				where: { id: payload.otpId },
				select: { used: true, consumedAt: true, createdAt: true },
			});
			if (!otp?.used || otp.consumedAt) return false;
			if (Date.now() - otp.createdAt.getTime() > SIGNUP_PROOF_TTL_MS) return false;
			return true;
		} catch {
			return false;
		}
	}

	private async consumeSignupProof(
		token: string,
		expected: {
			typ: 'signup_email' | 'signup_phone';
			email?: string;
			phone?: string;
			phoneCountryCode?: string;
		},
	): Promise<void> {
		let payload: SignupProofPayload;
		try {
			payload = await this.jwtService.verifyAsync<SignupProofPayload>(token);
		} catch {
			throw new BadRequestException(
				'Verification expired. Please request and enter the OTP codes again.',
			);
		}

		if (payload.typ !== expected.typ) {
			throw new BadRequestException('Invalid verification proof.');
		}
		if (expected.email && payload.email !== expected.email) {
			throw new BadRequestException('Email verification does not match.');
		}
		if (expected.phone && payload.phone !== expected.phone) {
			throw new BadRequestException('WhatsApp verification does not match.');
		}
		if (
			expected.phoneCountryCode
			&& payload.phoneCountryCode !== expected.phoneCountryCode
		) {
			throw new BadRequestException('WhatsApp verification does not match.');
		}

		const consumed = await this.prisma.otpCode.updateMany({
			where: {
				id: payload.otpId,
				used: true,
				consumedAt: null,
				createdAt: { gte: new Date(Date.now() - SIGNUP_PROOF_TTL_MS) },
				...(expected.typ === 'signup_email'
					? { email: expected.email, purpose: OtpPurpose.EMAIL_VERIFY }
					: {
						phone: expected.phone,
						phoneCountryCode: expected.phoneCountryCode,
						purpose: OtpPurpose.PHONE_VERIFY,
					}),
			},
			data: { consumedAt: new Date() },
		});

		if (consumed.count !== 1) {
			throw new BadRequestException(
				'Verification already used or expired. Please verify again.',
			);
		}
	}

	/**
	 * Find latest unused OTP for the lookup keys, enforce attempt limits,
	 * compare hashed codes, and mark used on success.
	 */
	private async consumeOtpOrThrow(args: {
		lookup: {
			userId?: string;
			email?: string;
			phone?: string;
			phoneCountryCode?: string;
			purpose: OtpPurpose;
		};
		code: string;
		invalidMessage: string;
		asUnauthorized?: boolean;
	}) {
		const fail = (message: string): never => {
			if (args.asUnauthorized) {
				throw new UnauthorizedException(message);
			}
			throw new BadRequestException(message);
		};

		const otp = await this.prisma.otpCode.findFirst({
			where: {
				...args.lookup,
				used: false,
				expiresAt: { gt: new Date() },
			},
			orderBy: { createdAt: 'desc' },
		});

		if (!otp) {
			fail(args.invalidMessage);
		}
		const record = otp!;

		if (record.attemptCount >= OTP_MAX_ATTEMPTS) {
			await this.prisma.otpCode.update({
				where: { id: record.id },
				data: { used: true },
			});
			fail(args.invalidMessage);
		}

		if (!otpCodesMatch(args.code, record.code)) {
			const nextAttempts = record.attemptCount + 1;
			await this.prisma.otpCode.update({
				where: { id: record.id },
				data: {
					attemptCount: nextAttempts,
					...(nextAttempts >= OTP_MAX_ATTEMPTS ? { used: true } : {}),
				},
			});
			fail(args.invalidMessage);
		}

		const consumed = await this.prisma.otpCode.updateMany({
			where: { id: record.id, used: false },
			data: { used: true },
		});
		if (consumed.count !== 1) {
			fail(args.invalidMessage);
		}

		return record;
	}

	private frontendBaseUrl(): string {
		return (
			process.env.CLIENT_URL
			|| process.env.FRONTEND_BASE_URL
			|| process.env.FRONTEND_URL
			|| 'http://localhost:3000'
		).replace(/\/$/, '');
	}

	/**
	 * Issues a new 7-day email verification link, invalidating any previous token.
	 * @param toEmail Optional override destination (e.g. pending email change).
	 */
	async issueAndSendEmailVerification(
		userId: string,
		options?: { toEmail?: string; forPendingChange?: boolean },
	): Promise<{
		success: true;
		message: string;
		sentAt: Date;
		expiresAt: Date;
		email: string;
	}> {
		const user = await this.prisma.user.findUnique({ where: { id: userId } });
		if (!user) {
			throw new BadRequestException('Account not found.');
		}

		const destination = this.normalizeEmail(options?.toEmail || user.email || '');
		if (!destination) {
			throw new BadRequestException('No email address on this account.');
		}

		if (!options?.forPendingChange && user.emailVerified && !user.pendingEmail) {
			throw new BadRequestException('This email is already verified.');
		}

		const now = Date.now();
		if (
			user.emailVerificationSentAt
			&& now - user.emailVerificationSentAt.getTime() < EMAIL_VERIFY_RESEND_COOLDOWN_MS
		) {
			throw new BadRequestException(
				'Please wait about a minute before requesting another verification email.',
			);
		}

		const rawToken = randomBytes(32).toString('hex');
		const tokenHash = hashEmailVerificationToken(rawToken);
		const expiresAt = new Date(now + EMAIL_VERIFY_TTL_MS);
		const sentAt = new Date(now);

		await this.prisma.user.update({
			where: { id: user.id },
			data: {
				emailVerificationTokenHash: tokenHash,
				emailVerificationExpiresAt: expiresAt,
				emailVerificationSentAt: sentAt,
			},
		});

		const verifyUrl = `${this.frontendBaseUrl()}/verify-email?token=${encodeURIComponent(rawToken)}`;
		await this.emailService.sendEmailVerificationLink({
			to: destination,
			verifyUrl,
			name: user.fullName || user.firstName,
			expiresAt,
		});

		return {
			success: true,
			message: 'Verification email sent. Open the link in your inbox to continue.',
			sentAt,
			expiresAt,
			email: destination,
		};
	}

	async resendEmailVerification(userId: string) {
		const user = await this.prisma.user.findUnique({
			where: { id: userId },
			select: { pendingEmail: true },
		});
		return this.issueAndSendEmailVerification(userId, {
			toEmail: user?.pendingEmail || undefined,
			forPendingChange: Boolean(user?.pendingEmail),
		});
	}

	/**
	 * Confirms email ownership from a verification link token (works logged out).
	 * If the account has a pendingEmail, the link confirms that address and applies the change.
	 */
	async verifyEmailByToken(token: string): Promise<{
		success: boolean;
		status: 'verified' | 'already_verified' | 'expired' | 'invalid';
		message: string;
		emailVerified?: boolean;
		email?: string | null;
		emailVerifiedAt?: string | null;
	}> {
		const raw = String(token || '').trim();
		if (!raw || raw.length < 20) {
			return {
				success: false,
				status: 'invalid',
				message: 'This verification link is invalid.',
			};
		}

		const tokenHash = hashEmailVerificationToken(raw);
		const user = await this.prisma.user.findFirst({
			where: { emailVerificationTokenHash: tokenHash },
		});

		if (!user) {
			return {
				success: false,
				status: 'invalid',
				message: 'This verification link is invalid.',
			};
		}

		const pendingEmail = user.pendingEmail
			? this.normalizeEmail(user.pendingEmail)
			: null;
		const applyingPendingChange = Boolean(pendingEmail);

		if (user.emailVerified && !applyingPendingChange) {
			await this.prisma.user.update({
				where: { id: user.id },
				data: {
					emailVerificationTokenHash: null,
					emailVerificationExpiresAt: null,
				},
			});
			return {
				success: true,
				status: 'already_verified',
				message: 'This email is already verified.',
				emailVerified: true,
				email: user.email,
				emailVerifiedAt: user.emailVerifiedAt
					? user.emailVerifiedAt.toISOString()
					: null,
			};
		}

		if (
			!user.emailVerificationExpiresAt
			|| user.emailVerificationExpiresAt.getTime() < Date.now()
		) {
			return {
				success: false,
				status: 'expired',
				message: 'This verification link has expired.',
			};
		}

		if (applyingPendingChange && pendingEmail) {
			const conflict = await this.prisma.user.findFirst({
				where: { email: pendingEmail, NOT: { id: user.id } },
				select: { id: true },
			});
			if (conflict) {
				return {
					success: false,
					status: 'invalid',
					message: 'That email is already in use by another account.',
				};
			}
		}

		const verifiedAt = new Date();
		const nextEmail = applyingPendingChange ? pendingEmail! : user.email;
		await this.prisma.$transaction(async (tx) => {
			await tx.user.update({
				where: { id: user.id },
				data: {
					...(applyingPendingChange
						? {
								email: nextEmail,
								pendingEmail: null,
							}
						: {}),
					emailVerified: true,
					emailVerifiedAt: verifiedAt,
					emailVerificationTokenHash: null,
					emailVerificationExpiresAt: null,
					...(user.phoneVerified
						? { contactVerificationDeadline: null, verificationHeldAt: null }
						: {}),
				},
			});
			await tx.profile.updateMany({
				where: {
					OR: [
						{ candidateUserId: user.id },
						{ createdByUserId: user.id, candidateEmail: user.email },
						...(applyingPendingChange && nextEmail
							? [{ createdByUserId: user.id, candidateEmail: nextEmail }]
							: []),
					],
				},
				data: {
					candidateEmailVerified: true,
					...(applyingPendingChange && nextEmail
						? { candidateEmail: nextEmail }
						: {}),
				},
			});
			if (user.phoneVerified) {
				await tx.profile.updateMany({
					where: {
						OR: [
							{ candidateUserId: user.id },
							{ createdByUserId: user.id },
						],
						verificationStatus: 'ON_HOLD',
					},
					data: { verificationStatus: 'DOCUMENT_PENDING' },
				});
			}
		});

		return {
			success: true,
			status: 'verified',
			message: applyingPendingChange
				? 'Your email has been updated and verified.'
				: 'Your email has been verified.',
			emailVerified: true,
			email: nextEmail,
			emailVerifiedAt: verifiedAt.toISOString(),
		};
	}

	private safeUser(user: User) {
		const {
			passwordHash,
			emailVerificationTokenHash,
			...safe
		} = user as User & { emailVerificationTokenHash?: string | null };
		return {
			...safe,
			hasPassword: Boolean(passwordHash),
		};
	}
}