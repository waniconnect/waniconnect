import {
	BadRequestException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { InviteDirection, InviteOtpChannel, InviteStatus, ProfileFor, Role } from '../prisma/client';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes, randomInt } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { WhatsAppService } from '../whatsapp/whatsapp.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AcceptInviteDto } from './dto/accept-invite.dto';
import { SendInviteDto } from './dto/send-invite.dto';
import { hashOtpCode, otpCodesMatch } from '../auth/otp-security';
import { recordAffirmativeConsents } from '../common/consent.util';

const INVITE_EMAIL_VERIFY_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const INVITE_EMAIL_VERIFY_RESEND_COOLDOWN_MS = 60 * 1000;

function hashInviteEmailVerificationToken(token: string): string {
	return createHash('sha256')
		.update(`wani-invite-email-verify:${String(token || '').trim()}`)
		.digest('hex');
}

@Injectable()
export class InviteService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly emailService: EmailService,
		private readonly whatsAppService: WhatsAppService,
		private readonly notificationsService: NotificationsService,
	) {}

	private frontendBaseUrl(): string {
		return (
			process.env.FRONTEND_BASE_URL?.replace(/\/$/, '') ||
			process.env.FRONTEND_URL?.replace(/\/$/, '') ||
			process.env.CLIENT_URL?.replace(/\/$/, '') ||
			'http://localhost:3000'
		);
	}

	async sendInvite(senderId: string, dto: SendInviteDto) {
		const profile = await this.prisma.profile.findUnique({
			where: { id: dto.profileId },
		});

		if (!profile) {
			throw new NotFoundException('Profile not found');
		}

		if (profile.createdByUserId !== senderId) {
			throw new BadRequestException('You can only send invites for your profiles');
		}

		const sender = await this.prisma.user.findUnique({
			where: { id: senderId },
			select: { fullName: true, email: true },
		});

		const invitePhone = dto.invitePhone
			? dto.invitePhone.replace(/\D/g, '')
			: profile.candidatePhone;
		// Never treat the creator's own email as the candidate invite email
		// (creator signup often copies it onto profile.candidateEmail).
		const rawInviteEmail = dto.inviteEmail
			? dto.inviteEmail.trim().toLowerCase()
			: (profile.candidateEmail || null)?.trim().toLowerCase() || null;
		const creatorEmail = sender?.email?.trim().toLowerCase() || null;
		const inviteEmail =
			rawInviteEmail && creatorEmail && rawInviteEmail === creatorEmail
				? null
				: rawInviteEmail;

		if (!invitePhone) {
			throw new BadRequestException(
				'Candidate WhatsApp number is required for invite delivery.',
			);
		}

		const expiresAt = new Date(
			Date.now() + (dto.expiresInHours || 24 * 7) * 60 * 60 * 1000,
		);
		const now = new Date();
		const existing = await this.prisma.profileInvite.findUnique({
			where: {
				profileId_direction: {
					profileId: dto.profileId,
					direction: InviteDirection.TO_CANDIDATE,
				},
			},
		});
		const shouldRotateToken =
			!existing
			|| existing.status !== InviteStatus.PENDING
			|| existing.expiresAt <= now;

		const invite = await this.prisma.profileInvite.upsert({
			where: {
				profileId_direction: {
					profileId: dto.profileId,
					direction: InviteDirection.TO_CANDIDATE,
				},
			},
			create: {
				senderId,
				profileId: dto.profileId,
				direction: InviteDirection.TO_CANDIDATE,
				status: InviteStatus.PENDING,
				invitePhone,
				inviteEmail,
				expiresAt,
				lastSentAt: now,
			},
			update: {
				status: InviteStatus.PENDING,
				invitePhone,
				inviteEmail,
				otpVerifiedAt: null,
				emailOtpVerifiedAt: null,
				phoneOtpVerifiedAt: null,
				emailVerificationTokenHash: null,
				emailVerificationExpiresAt: null,
				emailVerificationSentAt: null,
				expiresAt,
				acceptedAt: null,
				lastSentAt: now,
				...(shouldRotateToken ? { token: undefined } : {}),
			},
		});

		// Prisma ignores `token: undefined`; rotate explicitly when expired/accepted.
		const activeInvite = shouldRotateToken && existing
			? await this.prisma.profileInvite.update({
				where: { id: invite.id },
				data: {
					token: `inv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`,
				},
			})
			: invite;

		await this.prisma.inviteOtp.deleteMany({ where: { inviteId: activeInvite.id } });

		await this.deliverCandidateInviteWhatsApp({
			inviteToken: activeInvite.token,
			invitePhone,
			phoneCountryCode: profile.candidatePhoneCountryCode || '91',
			candidateName: profile.candidateFullName,
			creatorName: sender?.fullName,
			creatorRelation: profile.creatorRelation,
			expiresAt: activeInvite.expiresAt,
		});

		return {
			success: true,
			token: activeInvite.token,
			expiresAt: activeInvite.expiresAt,
			lastSentAt: activeInvite.lastSentAt,
			channel: 'WHATSAPP' as const,
		};
	}

	/**
	 * Creator resend for their own unclaimed profile invite.
	 * Does not require matching/verification unlock — only JWT + CREATOR role.
	 */
	async resendMyInvite(senderId: string, profileId?: string) {
		const profile = profileId
			? await this.prisma.profile.findUnique({ where: { id: profileId } })
			: await this.prisma.profile.findFirst({
				where: { createdByUserId: senderId },
				orderBy: { createdAt: 'desc' },
			});

		if (!profile) {
			throw new NotFoundException('Profile not found');
		}
		if (profile.createdByUserId !== senderId) {
			throw new BadRequestException('You can only resend invites for your profiles');
		}

		// Orphaned claim (candidate user deleted): heal and allow re-invite.
		if (profile.isClaimed && !profile.candidateUserId) {
			await this.prisma.profile.update({
				where: { id: profile.id },
				data: {
					isClaimed: false,
					candidateEmailVerified: false,
					candidatePhoneVerified: false,
				},
			});
		} else if (profile.isClaimed) {
			throw new BadRequestException('This profile has already been claimed by the candidate');
		}

		// Omit inviteEmail when it is only the creator placeholder — sendInvite
		// also strips creator email, but avoid feeding it through the DTO path.
		return this.sendInvite(senderId, {
			profileId: profile.id,
			invitePhone: profile.candidatePhone || undefined,
		});
	}

	/** Admin console: re-deliver pending invite over WhatsApp without recreating the invite. */
	async adminResendInviteEmail(inviteId: string) {
		const invite = await this.prisma.profileInvite.findUnique({
			where: { id: inviteId },
			include: {
				sender: { select: { id: true, fullName: true } },
				profile: {
					select: {
						candidateFullName: true,
						candidatePhoneCountryCode: true,
						creatorRelation: true,
					},
				},
			},
		});
		if (!invite) throw new NotFoundException('Invite not found');
		if (invite.status !== InviteStatus.PENDING || invite.expiresAt <= new Date()) {
			throw new BadRequestException('Invite is not active');
		}
		if (!invite.invitePhone) {
			throw new BadRequestException('Invite has no WhatsApp number to deliver to');
		}

		await this.deliverCandidateInviteWhatsApp({
			inviteToken: invite.token,
			invitePhone: invite.invitePhone,
			phoneCountryCode: invite.profile?.candidatePhoneCountryCode || '91',
			candidateName: invite.profile?.candidateFullName,
			creatorName: invite.sender?.fullName,
			creatorRelation: invite.profile?.creatorRelation,
			expiresAt: invite.expiresAt,
		});

		await this.prisma.profileInvite.update({
			where: { id: invite.id },
			data: { lastSentAt: new Date() },
		});

		return {
			success: true,
			invitePhone: invite.invitePhone,
			inviteEmail: invite.inviteEmail,
			expiresAt: invite.expiresAt,
			senderId: invite.senderId,
			channel: 'WHATSAPP' as const,
		};
	}

	private formatCreatorInviteLabel(
		creatorName?: string | null,
		creatorRelation?: string | null,
	): string {
		const name = String(creatorName || '').trim() || 'A family member';
		const relation = String(creatorRelation || '').trim();
		if (!relation || relation === 'Other') return name;
		return `${name} (${relation})`;
	}

	private async deliverCandidateInviteWhatsApp(args: {
		inviteToken: string;
		invitePhone: string;
		phoneCountryCode?: string | null;
		candidateName?: string | null;
		creatorName?: string | null;
		creatorRelation?: string | null;
		expiresAt: Date;
	}) {
		const toE164 = this.whatsAppService.buildE164(
			args.phoneCountryCode || '91',
			args.invitePhone,
		);
		const inviteSlug = this.buildInviteSlug(args.candidateName, args.creatorName);
		const invitePath = `${inviteSlug}?t=${encodeURIComponent(args.inviteToken)}`;
		const firstName = String(args.candidateName || '')
			.trim()
			.split(/\s+/)[0] || 'there';

		await this.whatsAppService.sendCandidateProfileInvite({
			toE164,
			candidateName: firstName,
			creatorName: this.formatCreatorInviteLabel(args.creatorName, args.creatorRelation),
			invitePath,
		});
	}

	/**
	 * EMAIL → signup-style verify-email link (no 6-digit OTP).
	 * WHATSAPP → 6-digit OTP via WhatsApp (unchanged).
	 */
	async sendInviteOtp(token: string, channelInput: 'EMAIL' | 'WHATSAPP' = 'EMAIL') {
		const channel = channelInput === 'WHATSAPP'
			? InviteOtpChannel.WHATSAPP
			: InviteOtpChannel.EMAIL;

		const invite = await this.prisma.profileInvite.findUnique({
			where: { token },
			include: {
				profile: {
					select: {
						candidateFullName: true,
						candidatePhoneCountryCode: true,
					},
				},
			},
		});

		if (!invite) {
			throw new NotFoundException('Invite not found');
		}

		if (invite.status !== InviteStatus.PENDING) {
			throw new BadRequestException('Invite is no longer valid');
		}

		if (invite.expiresAt <= new Date()) {
			throw new BadRequestException('Invite has expired');
		}

		if (channel === InviteOtpChannel.EMAIL) {
			return this.sendInviteEmailVerification(invite);
		}

		if (!invite.invitePhone) {
			throw new BadRequestException(
				'Invite WhatsApp number is missing. Ask the creator to include the candidate WhatsApp on the profile.',
			);
		}
		if (invite.phoneOtpVerifiedAt) {
			return { success: true, message: 'WhatsApp already verified', alreadyVerified: true };
		}

		const recentCount = await this.prisma.inviteOtp.count({
			where: {
				inviteId: invite.id,
				channel: InviteOtpChannel.WHATSAPP,
				createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) },
			},
		});
		if (recentCount >= 3) {
			throw new BadRequestException(
				'Too many OTP requests. Please try again in a few minutes.',
			);
		}

		const code = this.generateOtpCode();
		const otpRecord = await this.prisma.inviteOtp.create({
			data: {
				inviteId: invite.id,
				channel: InviteOtpChannel.WHATSAPP,
				code: hashOtpCode(code),
				expiresAt: new Date(Date.now() + 10 * 60 * 1000),
			},
		});

		try {
				const phoneCountryCode = this.normalizeCountryCode(
					invite.invitePhoneCountryCode || invite.profile?.candidatePhoneCountryCode,
				);
			const toE164 = this.whatsAppService.buildE164(phoneCountryCode, invite.invitePhone!);
			const sendResult = await this.whatsAppService.sendOtp({ toE164, code });
			return {
				success: true,
				message: 'WhatsApp OTP sent',
				channel: 'WHATSAPP',
				usedDevBypass: Boolean(sendResult.usedDevBypass),
			};
		} catch (error) {
			await this.prisma.inviteOtp.deleteMany({ where: { id: otpRecord.id } });
			throw error;
		}
	}

	private async sendInviteEmailVerification(invite: {
		id: string;
		token: string;
		inviteEmail: string | null;
		emailOtpVerifiedAt: Date | null;
		emailVerificationSentAt: Date | null;
		profile?: { candidateFullName?: string | null } | null;
	}) {
		if (!invite.inviteEmail) {
			throw new BadRequestException(
				'Invite email is missing. Email verification is required for invite acceptance.',
			);
		}
		if (invite.emailOtpVerifiedAt) {
			return {
				success: true,
				message: 'Email already verified',
				alreadyVerified: true,
				channel: 'EMAIL',
			};
		}

		const now = Date.now();
		if (
			invite.emailVerificationSentAt
			&& now - invite.emailVerificationSentAt.getTime() < INVITE_EMAIL_VERIFY_RESEND_COOLDOWN_MS
		) {
			throw new BadRequestException(
				'Please wait about a minute before requesting another verification email.',
			);
		}

		const rawToken = randomBytes(32).toString('hex');
		const tokenHash = hashInviteEmailVerificationToken(rawToken);
		const expiresAt = new Date(now + INVITE_EMAIL_VERIFY_TTL_MS);
		const sentAt = new Date(now);

		await this.prisma.profileInvite.update({
			where: { id: invite.id },
			data: {
				emailVerificationTokenHash: tokenHash,
				emailVerificationExpiresAt: expiresAt,
				emailVerificationSentAt: sentAt,
			},
		});

		const verifyUrl =
			`${this.frontendBaseUrl()}/verify-email`
			+ `?token=${encodeURIComponent(rawToken)}`
			+ `&purpose=invite`
			+ `&inviteToken=${encodeURIComponent(invite.token)}`;

		try {
			await this.emailService.sendEmailVerificationLink({
				to: invite.inviteEmail,
				verifyUrl,
				name: invite.profile?.candidateFullName || null,
				expiresAt,
				subject: 'Verify your email',
				bodyText:
					'Please confirm this email address to continue accepting your profile invite on Wani Connect.',
			});
		} catch (error) {
			await this.prisma.profileInvite.update({
				where: { id: invite.id },
				data: {
					emailVerificationTokenHash: null,
					emailVerificationExpiresAt: null,
					emailVerificationSentAt: null,
				},
			});
			throw error;
		}

		return {
			success: true,
			message: 'Verification email sent',
			channel: 'EMAIL',
			sentAt,
			expiresAt,
		};
	}

	/**
	 * Confirms invite email from the verify-email link (same UX as signup).
	 */
	async verifyInviteEmailByToken(rawToken: string): Promise<{
		success: boolean;
		status: 'verified' | 'already_verified' | 'expired' | 'invalid';
		message: string;
		inviteToken?: string;
	}> {
		const raw = String(rawToken || '').trim();
		if (!raw || raw.length < 16) {
			return {
				success: false,
				status: 'invalid',
				message: 'This verification link is invalid.',
			};
		}

		const tokenHash = hashInviteEmailVerificationToken(raw);
		const invite = await this.prisma.profileInvite.findFirst({
			where: { emailVerificationTokenHash: tokenHash },
		});

		if (!invite) {
			return {
				success: false,
				status: 'invalid',
				message: 'This verification link is invalid.',
			};
		}

		if (invite.status !== InviteStatus.PENDING || invite.expiresAt <= new Date()) {
			return {
				success: false,
				status: 'invalid',
				message: 'This invite is no longer valid. Ask for a new invite.',
				inviteToken: invite.token,
			};
		}

		if (invite.emailOtpVerifiedAt) {
			return {
				success: true,
				status: 'already_verified',
				message: 'This email is already verified. You can continue accepting your invite.',
				inviteToken: invite.token,
			};
		}

		if (
			!invite.emailVerificationExpiresAt
			|| invite.emailVerificationExpiresAt <= new Date()
		) {
			return {
				success: false,
				status: 'expired',
				message: 'This verification link has expired. Request a new one from your invite page.',
				inviteToken: invite.token,
			};
		}

		const now = new Date();
		await this.prisma.$transaction(async (tx) => {
			const updated = await tx.profileInvite.update({
				where: { id: invite.id },
				data: {
					emailOtpVerifiedAt: now,
					emailVerificationTokenHash: null,
					emailVerificationExpiresAt: null,
				},
			});

			const phoneRequired = Boolean(updated.invitePhone);
			const phoneDone = !phoneRequired || Boolean(updated.phoneOtpVerifiedAt);
			if (phoneDone && !updated.otpVerifiedAt) {
				await tx.profileInvite.update({
					where: { id: invite.id },
					data: { otpVerifiedAt: now },
				});
			}
		});

		return {
			success: true,
			status: 'verified',
			message: 'Email verified. Continue on your invite page to finish setup.',
			inviteToken: invite.token,
		};
	}

	async verifyInviteOtp(
		token: string,
		code: string,
		channelInput: 'EMAIL' | 'WHATSAPP' = 'EMAIL',
	) {
		const channel = channelInput === 'WHATSAPP'
			? InviteOtpChannel.WHATSAPP
			: InviteOtpChannel.EMAIL;

		if (channel === InviteOtpChannel.EMAIL) {
			throw new BadRequestException(
				'Email is verified via the link in your inbox, not a code. Open the Verify email email, then return here.',
			);
		}

		const invite = await this.prisma.profileInvite.findUnique({
			where: { token },
		});

		if (!invite) {
			throw new NotFoundException('Invite not found');
		}

		if (invite.status !== InviteStatus.PENDING || invite.expiresAt <= new Date()) {
			throw new BadRequestException('Invite is invalid or expired');
		}

		if (invite.phoneOtpVerifiedAt) {
			return {
				success: true,
				message: 'WhatsApp already verified',
				channel: 'WHATSAPP',
				alreadyVerified: true,
			};
		}

		const otpCandidates = await this.prisma.inviteOtp.findMany({
			where: {
				inviteId: invite.id,
				channel: InviteOtpChannel.WHATSAPP,
				used: false,
				expiresAt: { gt: new Date() },
			},
			orderBy: { createdAt: 'desc' },
			take: 8,
		});

		const otp = otpCandidates.find((row) => otpCodesMatch(code, row.code));

		if (!otp) {
			throw new BadRequestException('Invalid or expired OTP');
		}

		const now = new Date();
		await this.prisma.$transaction(async (tx) => {
			await tx.inviteOtp.update({
				where: { id: otp.id },
				data: { used: true },
			});

			const updated = await tx.profileInvite.update({
				where: { id: invite.id },
				data: { phoneOtpVerifiedAt: now },
			});

			const emailDone = Boolean(updated.emailOtpVerifiedAt || updated.otpVerifiedAt);
			const phoneDone = Boolean(updated.phoneOtpVerifiedAt);

			if (emailDone && phoneDone && !updated.otpVerifiedAt) {
				await tx.profileInvite.update({
					where: { id: invite.id },
					data: { otpVerifiedAt: now },
				});
			}
		});

		return {
			success: true,
			message: 'WhatsApp OTP verified',
			channel: 'WHATSAPP',
		};
	}

	async acceptInvite(dto: AcceptInviteDto) {
		if (dto.legalConsentAccepted !== true) {
			throw new BadRequestException(
				'You must accept the Privacy Policy, Terms, and Usage Policy to continue.',
			);
		}

		const invite = await this.prisma.profileInvite.findUnique({
			where: { token: dto.token },
			include: { profile: true },
		});

		if (!invite) {
			throw new NotFoundException('Invite not found');
		}

		if (invite.status !== InviteStatus.PENDING) {
			throw new BadRequestException('Invite is no longer valid');
		}

		if (invite.expiresAt <= new Date()) {
			throw new BadRequestException('Invite has expired');
		}

		if (invite.direction === InviteDirection.TO_CREATOR) {
			// Family-manager invites are delivered and verified on WhatsApp only.
			if (!invite.invitePhone) {
				throw new BadRequestException(
					'Invite WhatsApp number is missing. Ask them to resend the invite with a valid WhatsApp number.',
				);
			}
			if (!invite.phoneOtpVerifiedAt && !invite.otpVerifiedAt) {
				throw new BadRequestException(
					'Please verify your WhatsApp OTP before creating your login',
				);
			}
		} else {
			// Candidate invites are WhatsApp-only — no email verification required.
			if (!invite.phoneOtpVerifiedAt && !invite.otpVerifiedAt) {
				throw new BadRequestException(
					'Please verify your WhatsApp OTP before creating your login',
				);
			}
		}

		if (dto.otpCode) {
			const otpCandidates = await this.prisma.inviteOtp.findMany({
				where: {
					inviteId: invite.id,
					used: true,
				},
				orderBy: { createdAt: 'desc' },
				take: 8,
			});
			const otp = otpCandidates.find((row) => otpCodesMatch(dto.otpCode!, row.code));

			if (!otp) {
				throw new BadRequestException('Invalid OTP for invite acceptance');
			}
		}

		if (invite.direction === InviteDirection.TO_CREATOR) {
			return this.acceptCreatorInvite(invite, dto);
		}

		return this.acceptCandidateInvite(invite, dto);
	}

	private async acceptCandidateInvite(
		invite: {
			id: string;
			profileId: string;
			inviteEmail: string | null;
			invitePhone: string | null;
			emailOtpVerifiedAt: Date | null;
			phoneOtpVerifiedAt: Date | null;
			otpVerifiedAt: Date | null;
			profile: {
				candidateUserId: string | null;
				createdByUserId: string;
				candidateEmail: string | null;
				candidatePhone: string | null;
				candidatePhoneCountryCode: string | null;
				candidateDateOfBirth: Date | null;
				candidateFullName: string | null;
				candidateGender: string | null;
			};
		},
		dto: AcceptInviteDto,
	) {
		if (invite.profile.candidateUserId) {
			throw new BadRequestException('Invite already claimed');
		}

		const phone = (dto.phone
			? dto.phone.replace(/\D/g, '')
			: invite.invitePhone || invite.profile.candidatePhone || '')
			.replace(/\D/g, '');

		if (!phone) {
			throw new BadRequestException(
				'Candidate WhatsApp number is required for invite acceptance',
			);
		}

		const preferredEmail = (
			dto.email
			|| invite.inviteEmail
			|| invite.profile.candidateEmail
			|| ''
		)
			.trim()
			.toLowerCase() || null;

		// Creator signup often copies the creator's email onto profile.candidateEmail.
		// WhatsApp invite claim must not invent a candidate login with that email.
		const email = await this.resolveClaimEmail({
			preferredEmail,
			creatorUserId: invite.profile.createdByUserId,
		});

		await this.assertPhoneAvailableForInviteClaim(phone);

		const dateOfBirth = dto.dateOfBirth
			? this.parseOptionalDate(dto.dateOfBirth)
			: invite.profile.candidateDateOfBirth;

		const passwordHash = await bcrypt.hash(dto.password, 10);
		const phoneVerified = Boolean(invite.phoneOtpVerifiedAt || invite.otpVerifiedAt);
		const emailVerified = Boolean(email && (invite.emailOtpVerifiedAt || invite.otpVerifiedAt));

		const result = await this.prisma.$transaction(async (tx) => {
			const candidate = await tx.user.create({
				data: {
					role: Role.CANDIDATE,
					fullName: dto.fullName || invite.profile.candidateFullName,
					gender: dto.gender || invite.profile.candidateGender,
					dateOfBirth,
					email: email || undefined,
					phone,
					emailVerified,
					phoneVerified,
					phoneCountryCode: invite.profile.candidatePhoneCountryCode || '91',
					contactVerificationDeadline: null,
					passwordHash,
				},
			});

			const profile = await tx.profile.update({
				where: { id: invite.profileId },
				data: {
					candidateUserId: candidate.id,
					isClaimed: true,
					// Clear creator-owned placeholder email when claim uses WhatsApp-only identity.
					candidateEmail: email,
					candidateEmailVerified: emailVerified,
					candidatePhone: phone,
					candidatePhoneVerified: phoneVerified,
					candidateDateOfBirth: dateOfBirth || undefined,
					candidateFullName: dto.fullName || invite.profile.candidateFullName || undefined,
					candidateGender: dto.gender || invite.profile.candidateGender || undefined,
				},
			});

			await tx.profileInvite.update({
				where: { id: invite.id },
				data: {
					status: InviteStatus.ACCEPTED,
					acceptedAt: new Date(),
				},
			});

			await recordAffirmativeConsents(tx, candidate.id, 'invite-accept');

			return { candidate, profile };
		});

		const candidateName =
			result.candidate.fullName
			|| result.profile.candidateFullName
			|| 'Your candidate';
		await this.notificationsService.notifyCandidateJoined({
			creatorUserId: result.profile.createdByUserId,
			candidateName,
			profileId: result.profile.id,
		});

		await this.sendCandidateWelcomeSafe({
			phone: result.candidate.phone,
			phoneCountryCode: result.candidate.phoneCountryCode,
			fullName: result.candidate.fullName || result.profile.candidateFullName,
		});

		return {
			success: true,
			kind: 'candidate' as const,
			candidateUserId: result.candidate.id,
			profileId: result.profile.id,
			matchingGaps: this.getMatchingFieldGaps(result.profile),
		};
	}

	/**
	 * Prefer invite/dto email, but never attach an address already owned by another
	 * login (common bug: creator email stored as profile.candidateEmail).
	 */
	private async resolveClaimEmail(args: {
		preferredEmail: string | null;
		creatorUserId: string;
	}): Promise<string | null> {
		const email = args.preferredEmail?.trim().toLowerCase() || null;
		if (!email) return null;

		const owner = await this.prisma.user.findFirst({
			where: { email },
			select: { id: true, isActive: true, isBanned: true },
		});
		if (!owner) return email;

		// Soft-deleted leftover with this email — free the unique slot.
		if (!owner.isActive || owner.isBanned) {
			const suffix = `deleted_${Date.now()}_${owner.id.slice(0, 6)}`;
			await this.prisma.user.update({
				where: { id: owner.id },
				data: {
					email: `${suffix}@waniconnect.local`,
					isActive: false,
					isBanned: true,
				},
			});
			return email;
		}

		// Live account already owns this email (often the inviting creator).
		return null;
	}

	/**
	 * Block only live WhatsApp logins. Soft-deleted / flagged leftovers release the phone.
	 */
	private async assertPhoneAvailableForInviteClaim(phone: string): Promise<void> {
		const existing = await this.prisma.user.findFirst({
			where: { phone },
			select: {
				id: true,
				email: true,
				phone: true,
				isActive: true,
				isBanned: true,
			},
		});
		if (!existing) return;

		if (existing.isActive && !existing.isBanned) {
			throw new BadRequestException(
				'A user already exists with this WhatsApp number. Sign in instead, or ask support to free the number.',
			);
		}

		const suffix = `deleted_${Date.now()}_${existing.id.slice(0, 6)}`;
		await this.prisma.user.update({
			where: { id: existing.id },
			data: {
				phone: `${suffix}`,
				email: existing.email ? `${suffix}@waniconnect.local` : existing.email,
				isActive: false,
				isBanned: true,
			},
		});
	}

	private async acceptCreatorInvite(
		invite: {
			id: string;
			profileId: string;
			inviteEmail: string | null;
			invitePhone: string | null;
			invitePhoneCountryCode: string | null;
			creatorRelation: string | null;
			emailOtpVerifiedAt: Date | null;
			phoneOtpVerifiedAt: Date | null;
			otpVerifiedAt: Date | null;
			profile: {
				id: string;
				createdByUserId: string;
				candidateUserId: string | null;
				candidateFullName: string | null;
			};
		},
		dto: AcceptInviteDto,
	) {
		const profile = invite.profile;
		if (!profile.candidateUserId) {
			throw new BadRequestException('Candidate account is required before a creator can join');
		}
		if (profile.createdByUserId !== profile.candidateUserId) {
			throw new BadRequestException('This profile already has a family manager login');
		}

		const email = (invite.inviteEmail || dto.email || '').trim().toLowerCase();
		const phone = (invite.invitePhone || dto.phone || '').replace(/\D/g, '');
		if (!email) {
			throw new BadRequestException('Invite email is required');
		}

		const existing = await this.prisma.user.findFirst({
			where: {
				OR: [
					{ email },
					...(phone ? [{ phone }] : []),
				],
			},
		});
		if (existing) {
			throw new BadRequestException('A user already exists with this email/phone');
		}

		const relation = String(invite.creatorRelation || 'Family').trim() || 'Family';
		const fullName = String(dto.fullName || '').trim() || this.nameFromEmail(email) || relation;
		const { firstName, lastName } = this.splitName(fullName);
		const gender = this.genderFromCreatorRelation(relation);
		const passwordHash = await bcrypt.hash(dto.password, 10);
		const phoneCountryCode = this.normalizeCountryCode(invite.invitePhoneCountryCode);

		const result = await this.prisma.$transaction(async (tx) => {
			const creator = await tx.user.create({
				data: {
					role: Role.CREATOR,
					firstName,
					lastName,
					fullName,
					gender,
					email,
					phone: phone || null,
					phoneCountryCode,
					emailVerified: true,
					emailVerifiedAt: new Date(),
					phoneVerified: Boolean(invite.phoneOtpVerifiedAt || invite.otpVerifiedAt),
					passwordHash,
				},
			});

			const updatedProfile = await tx.profile.update({
				where: { id: profile.id },
				data: {
					createdByUserId: creator.id,
					creatorRelation: relation,
				},
			});

			await tx.profileInvite.update({
				where: { id: invite.id },
				data: {
					status: InviteStatus.ACCEPTED,
					acceptedAt: new Date(),
				},
			});

			await recordAffirmativeConsents(tx, creator.id, 'creator-invite-accept');

			return { creator, profile: updatedProfile };
		});

		await this.sendCreatorWelcomeSafe({
			phone: result.creator.phone,
			phoneCountryCode: result.creator.phoneCountryCode,
			fullName: result.creator.fullName,
			candidateFullName: invite.profile.candidateFullName,
		});

		return {
			success: true,
			kind: 'creator' as const,
			creatorUserId: result.creator.id,
			profileId: result.profile.id,
		};
	}

	/**
	 * Candidate Settings: family manager invite status.
	 */
	async getFamilyAccess(candidateUserId: string) {
		const profile = await this.prisma.profile.findFirst({
			where: { candidateUserId },
			include: {
				createdByUser: {
					select: { id: true, fullName: true, email: true, phone: true },
				},
			},
		});
		if (!profile) {
			throw new NotFoundException('Profile not found');
		}

		const selfOwned = profile.createdByUserId === profile.candidateUserId;
		const pendingInvite = await this.prisma.profileInvite.findUnique({
			where: {
				profileId_direction: {
					profileId: profile.id,
					direction: InviteDirection.TO_CREATOR,
				},
			},
		});

		const pendingActive =
			pendingInvite
			&& pendingInvite.status === InviteStatus.PENDING
			&& pendingInvite.expiresAt > new Date()
				? {
					id: pendingInvite.id,
					inviteEmail: pendingInvite.inviteEmail,
					invitePhone: pendingInvite.invitePhone,
					invitePhoneCountryCode: pendingInvite.invitePhoneCountryCode || '91',
					creatorRelation: pendingInvite.creatorRelation,
					expiresAt: pendingInvite.expiresAt,
					lastSentAt: pendingInvite.lastSentAt,
				}
				: null;

		const creator =
			!selfOwned && profile.createdByUser
				? {
					id: profile.createdByUser.id,
					fullName: profile.createdByUser.fullName,
					email: profile.createdByUser.email,
					phone: profile.createdByUser.phone,
					relation: profile.creatorRelation,
				}
				: null;

		return {
			profileId: profile.id,
			candidateName: profile.candidateFullName,
			canInvite: selfOwned && !pendingActive,
			selfOwned,
			pendingInvite: pendingActive,
			creator,
		};
	}

	async inviteCreator(candidateUserId: string, dto: {
		relation: string;
		relationOther?: string;
		inviteEmail: string;
		invitePhone: string;
		phoneCountryCode?: string;
	}) {
		const profile = await this.prisma.profile.findFirst({
			where: { candidateUserId },
			include: {
				candidateUser: { select: { fullName: true, firstName: true } },
			},
		});
		if (!profile) {
			throw new NotFoundException('Profile not found');
		}
		if (profile.createdByUserId !== profile.candidateUserId) {
			throw new BadRequestException(
				'Remove the current family manager before inviting someone new.',
			);
		}

		const relationRaw = String(dto.relation || '').trim();
		const relation =
			relationRaw === 'Other'
				? String(dto.relationOther || '').trim()
				: relationRaw;
		if (!relation) {
			throw new BadRequestException('Please choose how this person is related to you.');
		}

		const inviteEmail = String(dto.inviteEmail || '').trim().toLowerCase();
		const invitePhone = String(dto.invitePhone || '').replace(/\D/g, '');
		const phoneCountryCode = this.normalizeCountryCode(dto.phoneCountryCode);
		if (!inviteEmail) {
			throw new BadRequestException('Email is required');
		}
		if (invitePhone.length < 10) {
			throw new BadRequestException('A valid WhatsApp number is required');
		}

		const existingUser = await this.prisma.user.findFirst({
			where: {
				OR: [{ email: inviteEmail }, { phone: invitePhone }],
			},
		});
		if (existingUser) {
			throw new BadRequestException('A user already exists with this email or phone');
		}

		const now = new Date();
		const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
		const existing = await this.prisma.profileInvite.findUnique({
			where: {
				profileId_direction: {
					profileId: profile.id,
					direction: InviteDirection.TO_CREATOR,
				},
			},
		});
		const shouldRotateToken =
			!existing
			|| existing.status !== InviteStatus.PENDING
			|| existing.expiresAt <= now;

		const invite = await this.prisma.profileInvite.upsert({
			where: {
				profileId_direction: {
					profileId: profile.id,
					direction: InviteDirection.TO_CREATOR,
				},
			},
			create: {
				senderId: candidateUserId,
				profileId: profile.id,
				direction: InviteDirection.TO_CREATOR,
				status: InviteStatus.PENDING,
				creatorRelation: relation,
				inviteEmail,
				invitePhone,
				invitePhoneCountryCode: phoneCountryCode,
				expiresAt,
				lastSentAt: now,
			},
			update: {
				senderId: candidateUserId,
				status: InviteStatus.PENDING,
				creatorRelation: relation,
				inviteEmail,
				invitePhone,
				invitePhoneCountryCode: phoneCountryCode,
				otpVerifiedAt: null,
				emailOtpVerifiedAt: null,
				phoneOtpVerifiedAt: null,
				emailVerificationTokenHash: null,
				emailVerificationExpiresAt: null,
				emailVerificationSentAt: null,
				expiresAt,
				acceptedAt: null,
				lastSentAt: now,
			},
		});

		const activeInvite = shouldRotateToken && existing
			? await this.prisma.profileInvite.update({
				where: { id: invite.id },
				data: {
					token: `inv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`,
				},
			})
			: invite;

		await this.prisma.inviteOtp.deleteMany({ where: { inviteId: activeInvite.id } });

		const candidateName =
			profile.candidateFullName
			|| profile.candidateUser?.fullName
			|| 'A candidate';
		const inviteSlug = this.buildInviteSlug(candidateName, relation);
		const invitePath =
			`${inviteSlug}?t=${encodeURIComponent(activeInvite.token)}`
			+ `&kind=creator`;
		const candidateFirstName = String(candidateName || '')
			.trim()
			.split(/\s+/)[0] || 'there';
		const toE164 = this.whatsAppService.buildE164(phoneCountryCode, invitePhone);

		await this.whatsAppService.sendCreatorFamilyInvite({
			toE164,
			candidateName: candidateFirstName,
			relation,
			invitePath,
		});

		return {
			success: true,
			token: activeInvite.token,
			expiresAt: activeInvite.expiresAt,
			lastSentAt: activeInvite.lastSentAt,
			creatorRelation: relation,
		};
	}

	async cancelCreatorInvite(candidateUserId: string) {
		const profile = await this.prisma.profile.findFirst({
			where: { candidateUserId },
			select: { id: true },
		});
		if (!profile) {
			throw new NotFoundException('Profile not found');
		}

		const invite = await this.prisma.profileInvite.findUnique({
			where: {
				profileId_direction: {
					profileId: profile.id,
					direction: InviteDirection.TO_CREATOR,
				},
			},
		});
		if (!invite || invite.status !== InviteStatus.PENDING) {
			throw new BadRequestException('No pending family invite to cancel');
		}

		await this.prisma.inviteOtp.deleteMany({ where: { inviteId: invite.id } });
		await this.prisma.profileInvite.delete({ where: { id: invite.id } });

		return { success: true };
	}

	async removeCreator(candidateUserId: string) {
		const profile = await this.prisma.profile.findFirst({
			where: { candidateUserId },
		});
		if (!profile) {
			throw new NotFoundException('Profile not found');
		}
		if (!profile.candidateUserId || profile.createdByUserId === profile.candidateUserId) {
			throw new BadRequestException('There is no separate family manager to remove');
		}

		const creatorId = profile.createdByUserId;

		await this.prisma.$transaction(async (tx) => {
			await tx.profile.update({
				where: { id: profile.id },
				data: {
					createdByUserId: candidateUserId,
					// Candidate is now sole owner — treat as self-managed so UI
					// does not show "Family · Parent / invite not accepted".
					profileFor: ProfileFor.SELF,
					profileForOther: null,
					creatorRelation: '',
				},
			});

			const creatorInvites = await tx.profileInvite.findMany({
				where: {
					OR: [
						{ profileId: profile.id, direction: InviteDirection.TO_CREATOR },
						{ senderId: creatorId },
					],
				},
				select: { id: true },
			});
			const inviteIds = creatorInvites.map((i) => i.id);
			if (inviteIds.length) {
				await tx.inviteOtp.deleteMany({ where: { inviteId: { in: inviteIds } } });
				await tx.profileInvite.deleteMany({ where: { id: { in: inviteIds } } });
			}

			await tx.otpCode.deleteMany({ where: { userId: creatorId } });

			// Soft-clear notification FKs / chat that reference the user via cascades where defined.
			await tx.user.delete({ where: { id: creatorId } });
		});

		return { success: true };
	}

	private nameFromEmail(email: string): string {
		const local = String(email || '').split('@')[0] || '';
		const cleaned = local.replace(/[._-]+/g, ' ').trim();
		if (!cleaned) return '';
		return cleaned
			.split(/\s+/)
			.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
			.join(' ');
	}

	private splitName(fullName: string): { firstName: string; lastName: string } {
		const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
		if (parts.length === 0) return { firstName: 'Family', lastName: 'Manager' };
		if (parts.length === 1) return { firstName: parts[0], lastName: '' };
		return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
	}

	private genderFromCreatorRelation(relation: string): string | null {
		if (
			relation === 'Father'
			|| relation === 'Brother'
			|| relation === 'Uncle (Kaka)'
			|| relation === 'Uncle (Mama)'
		) {
			return 'Male';
		}
		if (
			relation === 'Mother'
			|| relation === 'Sister'
			|| relation === 'Aunt (Kaki)'
			|| relation === 'Aunt (Mami)'
		) {
			return 'Female';
		}
		return null;
	}

	private getMatchingFieldGaps(profile: {
		community?: string | null;
		currentCountry?: string | null;
		currentCountryOther?: string | null;
		currentCity?: string | null;
		currentCityOther?: string | null;
		birthName?: string | null;
		birthPlace?: string | null;
		birthLatitude?: unknown;
		birthLongitude?: unknown;
		birthTime?: string | null;
	}): string[] {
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
		return missing;
	}

	async validateToken(token: string) {
		const invite = await this.prisma.profileInvite.findUnique({
			where: { token },
			include: {
				profile: true,
				sender: { select: { fullName: true, email: true } },
			},
		});

		if (!invite) {
			throw new NotFoundException('Invite not found');
		}

		const expired = invite.expiresAt <= new Date();
		const valid = invite.status === InviteStatus.PENDING && !expired;
		const isCreatorInvite = invite.direction === InviteDirection.TO_CREATOR;
		const invitePhone = invite.invitePhone
			|| (isCreatorInvite ? null : invite.profile.candidatePhone)
			|| null;
		const phoneCountryCode = isCreatorInvite
			? (invite.invitePhoneCountryCode || '91')
			: (invite.profile.candidatePhoneCountryCode || '91');
		const emailVerified = Boolean(invite.emailOtpVerifiedAt || invite.otpVerifiedAt);
		const phoneVerified = Boolean(invite.phoneOtpVerifiedAt || invite.otpVerifiedAt);
		const requiresPhoneVerification = Boolean(invitePhone);
		// Family-manager (TO_CREATOR) invites are WhatsApp-only; email is for login later.
		const requiresEmailVerification = isCreatorInvite
			? false
			: Boolean(invite.inviteEmail);

		const creatorEmail = invite.sender?.email?.trim().toLowerCase() || null;
		const rawPublicEmail = (
			invite.inviteEmail
			|| (isCreatorInvite ? null : invite.profile.candidateEmail)
			|| null
		)?.trim().toLowerCase() || null;
		const publicInviteEmail =
			rawPublicEmail && creatorEmail && rawPublicEmail === creatorEmail
				? null
				: rawPublicEmail;

		return {
			valid,
			status: invite.status,
			expired,
			direction: invite.direction,
			kind: isCreatorInvite ? 'creator' : 'candidate',
			otpVerified:
				(!requiresEmailVerification || emailVerified)
				&& (!requiresPhoneVerification || phoneVerified),
			emailOtpVerified: emailVerified,
			phoneOtpVerified: phoneVerified,
			requiresPhoneVerification,
			requiresEmailVerification,
			expiresAt: invite.expiresAt,
			inviteEmail: publicInviteEmail,
			invitePhone,
			invitePhoneCountryCode: phoneCountryCode,
			creatorName: invite.sender?.fullName || null,
			creatorRelation: invite.creatorRelation || invite.profile.creatorRelation || null,
			profile: {
				id: invite.profile.id,
				candidateFullName: invite.profile.candidateFullName,
				profileFor: invite.profile.profileFor,
			},
		};
	}

	private normalizeCountryCode(value?: string | null): string {
		const digits = String(value || '91').replace(/\D/g, '');
		return digits || '91';
	}

	private welcomeFirstName(fullName?: string | null): string {
		return String(fullName || '').trim().split(/\s+/)[0] || 'there';
	}

	/** Fire-and-forget: never block invite accept if WhatsApp welcome fails. */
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
			console.error('WhatsApp candidate welcome send failed after invite accept', err);
		}
	}

	/** Fire-and-forget: never block creator invite accept if WhatsApp welcome fails. */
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
			console.error('WhatsApp creator welcome send failed after invite accept', err);
		}
	}

	private generateOtpCode(): string {
		return String(randomInt(100000, 1000000));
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

	private buildInviteSlug(candidateName?: string | null, creatorName?: string | null): string {
		const candidate = this.slugifyNamePart(candidateName);
		const creator = this.slugifyNamePart(creatorName);
		return `${candidate}-by-${creator}`;
	}

	private parseOptionalDate(value: string): Date {
		const parsed = new Date(value);
		if (Number.isNaN(parsed.getTime())) {
			throw new BadRequestException('Invalid date format');
		}
		return parsed;
	}
}
