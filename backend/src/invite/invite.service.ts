import {
	BadRequestException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { InviteOtpChannel, InviteStatus, Role } from '../prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { WhatsAppService } from '../whatsapp/whatsapp.service';
import { AcceptInviteDto } from './dto/accept-invite.dto';
import { SendInviteDto } from './dto/send-invite.dto';

@Injectable()
export class InviteService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly emailService: EmailService,
		private readonly whatsAppService: WhatsAppService,
	) {}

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
			select: { fullName: true },
		});

		const invitePhone = dto.invitePhone
			? dto.invitePhone.replace(/\D/g, '')
			: profile.candidatePhone;
		const inviteEmail = dto.inviteEmail
			? dto.inviteEmail.trim().toLowerCase()
			: profile.candidateEmail;

		if (!inviteEmail) {
			throw new BadRequestException(
				'Candidate email is required for invite delivery (invites are emailed only).',
			);
		}

		const expiresAt = new Date(
			Date.now() + (dto.expiresInHours || 24 * 7) * 60 * 60 * 1000,
		);
		const now = new Date();
		const existing = await this.prisma.profileInvite.findUnique({
			where: { profileId: dto.profileId },
		});
		const shouldRotateToken =
			!existing
			|| existing.status !== InviteStatus.PENDING
			|| existing.expiresAt <= now;

		const invite = await this.prisma.profileInvite.upsert({
			where: { profileId: dto.profileId },
			create: {
				senderId,
				profileId: dto.profileId,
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

		const frontendBaseUrl =
			process.env.FRONTEND_BASE_URL ||
			process.env.FRONTEND_URL ||
			'http://localhost:3000';
		const inviteSlug = this.buildInviteSlug(
			profile.candidateFullName,
			sender?.fullName,
		);
		const inviteUrl = `${frontendBaseUrl}/invite/${inviteSlug}?t=${encodeURIComponent(activeInvite.token)}`;

		await this.emailService.sendCandidateInviteEmail({
			to: activeInvite.inviteEmail ?? '',
			inviteUrl,
			candidateName: profile.candidateFullName,
			creatorName: sender?.fullName || undefined,
			expiresAt: activeInvite.expiresAt,
		});

		return {
			success: true,
			token: activeInvite.token,
			expiresAt: activeInvite.expiresAt,
			lastSentAt: activeInvite.lastSentAt,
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

		return this.sendInvite(senderId, {
			profileId: profile.id,
			inviteEmail: profile.candidateEmail || undefined,
			invitePhone: profile.candidatePhone || undefined,
		});
	}

	/** Admin console: re-deliver pending invite email without recreating the invite. */
	async adminResendInviteEmail(inviteId: string) {
		const invite = await this.prisma.profileInvite.findUnique({
			where: { id: inviteId },
			include: {
				sender: { select: { id: true, fullName: true } },
				profile: { select: { candidateFullName: true } },
			},
		});
		if (!invite) throw new NotFoundException('Invite not found');
		if (invite.status !== InviteStatus.PENDING || invite.expiresAt <= new Date()) {
			throw new BadRequestException('Invite is not active');
		}
		if (!invite.inviteEmail) {
			throw new BadRequestException('Invite has no email to deliver to');
		}

		const frontendBaseUrl =
			process.env.CLIENT_URL?.replace(/\/$/, '') ||
			process.env.FRONTEND_URL?.replace(/\/$/, '') ||
			'http://localhost:3000';
		const inviteSlug = this.buildInviteSlug(
			invite.profile?.candidateFullName,
			invite.sender?.fullName,
		);
		const inviteUrl = `${frontendBaseUrl}/invite/${inviteSlug}?t=${encodeURIComponent(invite.token)}`;

		await this.emailService.sendCandidateInviteEmail({
			to: invite.inviteEmail,
			inviteUrl,
			candidateName: invite.profile?.candidateFullName,
			creatorName: invite.sender?.fullName || undefined,
			expiresAt: invite.expiresAt,
		});

		return {
			success: true,
			inviteEmail: invite.inviteEmail,
			expiresAt: invite.expiresAt,
			senderId: invite.senderId,
		};
	}

	async sendInviteOtp(token: string, channelInput: 'EMAIL' | 'WHATSAPP' = 'EMAIL') {
		const channel = channelInput === 'WHATSAPP'
			? InviteOtpChannel.WHATSAPP
			: InviteOtpChannel.EMAIL;

		const invite = await this.prisma.profileInvite.findUnique({
			where: { token },
			include: {
				profile: {
					select: {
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
			if (!invite.inviteEmail) {
				throw new BadRequestException(
					'Invite email is missing. Email OTP is required for invite verification.',
				);
			}
			if (invite.emailOtpVerifiedAt) {
				return { success: true, message: 'Email already verified', alreadyVerified: true };
			}
		} else {
			if (!invite.invitePhone) {
				throw new BadRequestException(
					'Invite WhatsApp number is missing. Ask the creator to include the candidate WhatsApp on the profile.',
				);
			}
			if (invite.phoneOtpVerifiedAt) {
				return { success: true, message: 'WhatsApp already verified', alreadyVerified: true };
			}
		}

		const recentCount = await this.prisma.inviteOtp.count({
			where: {
				inviteId: invite.id,
				channel,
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
				channel,
				code,
				expiresAt: new Date(Date.now() + 10 * 60 * 1000),
			},
		});

		try {
			if (channel === InviteOtpChannel.EMAIL) {
				await this.emailService.sendInviteOtpEmail(invite.inviteEmail!, code);
			} else {
				const phoneCountryCode = this.normalizeCountryCode(
					invite.profile?.candidatePhoneCountryCode,
				);
				const toE164 = this.whatsAppService.buildE164(phoneCountryCode, invite.invitePhone!);
				const sendResult = await this.whatsAppService.sendOtp({ toE164, code });
				return {
					success: true,
					message: 'WhatsApp OTP sent',
					channel: 'WHATSAPP',
					usedDevBypass: Boolean(sendResult.usedDevBypass),
				};
			}
		} catch (error) {
			await this.prisma.inviteOtp.deleteMany({ where: { id: otpRecord.id } });
			throw error;
		}

		return {
			success: true,
			message: 'Invite email OTP sent',
			channel: 'EMAIL',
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

		const invite = await this.prisma.profileInvite.findUnique({
			where: { token },
		});

		if (!invite) {
			throw new NotFoundException('Invite not found');
		}

		if (invite.status !== InviteStatus.PENDING || invite.expiresAt <= new Date()) {
			throw new BadRequestException('Invite is invalid or expired');
		}

		if (channel === InviteOtpChannel.EMAIL && invite.emailOtpVerifiedAt) {
			return {
				success: true,
				message: 'Email already verified',
				channel: 'EMAIL',
				alreadyVerified: true,
			};
		}
		if (channel === InviteOtpChannel.WHATSAPP && invite.phoneOtpVerifiedAt) {
			return {
				success: true,
				message: 'WhatsApp already verified',
				channel: 'WHATSAPP',
				alreadyVerified: true,
			};
		}

		const otp = await this.prisma.inviteOtp.findFirst({
			where: {
				inviteId: invite.id,
				channel,
				code,
				used: false,
				expiresAt: { gt: new Date() },
			},
			orderBy: { createdAt: 'desc' },
		});

		if (!otp) {
			throw new BadRequestException('Invalid or expired OTP');
		}

		const now = new Date();
		await this.prisma.$transaction(async (tx) => {
			await tx.inviteOtp.update({
				where: { id: otp.id },
				data: { used: true },
			});

			const patch =
				channel === InviteOtpChannel.EMAIL
					? { emailOtpVerifiedAt: now }
					: { phoneOtpVerifiedAt: now };

			const updated = await tx.profileInvite.update({
				where: { id: invite.id },
				data: patch,
			});

			const emailDone = Boolean(updated.emailOtpVerifiedAt);
			const phoneRequired = Boolean(updated.invitePhone);
			const phoneDone = !phoneRequired || Boolean(updated.phoneOtpVerifiedAt);

			if (emailDone && phoneDone && !updated.otpVerifiedAt) {
				await tx.profileInvite.update({
					where: { id: invite.id },
					data: { otpVerifiedAt: now },
				});
			}
		});

		return {
			success: true,
			message: channel === InviteOtpChannel.EMAIL
				? 'Email OTP verified'
				: 'WhatsApp OTP verified',
			channel: channel === InviteOtpChannel.EMAIL ? 'EMAIL' : 'WHATSAPP',
		};
	}

	async acceptInvite(dto: AcceptInviteDto) {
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

		if (invite.profile.candidateUserId) {
			throw new BadRequestException('Invite already claimed');
		}

		if (!invite.emailOtpVerifiedAt && !invite.otpVerifiedAt) {
			throw new BadRequestException(
				'Please verify your email OTP before creating candidate login',
			);
		}

		if (invite.invitePhone && !invite.phoneOtpVerifiedAt && !invite.otpVerifiedAt) {
			throw new BadRequestException(
				'Please verify your WhatsApp OTP before creating candidate login',
			);
		}

		// Prefer the OTP just entered in this session; if the invite was already
		// verified earlier, allow activation without re-entering the code.
		if (dto.otpCode) {
			const otp = await this.prisma.inviteOtp.findFirst({
				where: {
					inviteId: invite.id,
					code: dto.otpCode,
					used: true,
				},
				orderBy: { createdAt: 'desc' },
			});

			if (!otp) {
				throw new BadRequestException('Invalid OTP for invite acceptance');
			}
		}

		const email = dto.email
			? dto.email.trim().toLowerCase()
			: invite.inviteEmail || invite.profile.candidateEmail;
		const phone = dto.phone
			? dto.phone.replace(/\D/g, '')
			: invite.invitePhone || invite.profile.candidatePhone;

		if (!email) {
			throw new BadRequestException(
				'Candidate email is required for invite acceptance verification',
			);
		}

		const existing = await this.prisma.user.findFirst({
			where: {
				OR: [
					...(email ? [{ email }] : []),
					...(phone ? [{ phone }] : []),
				],
			},
		});

		if (existing) {
			throw new BadRequestException('A user already exists with this email/phone');
		}

		const dateOfBirth = dto.dateOfBirth
			? this.parseOptionalDate(dto.dateOfBirth)
			: invite.profile.candidateDateOfBirth;

		const passwordHash = await bcrypt.hash(dto.password, 10);

		const result = await this.prisma.$transaction(async (tx) => {
			const candidate = await tx.user.create({
				data: {
					role: Role.CANDIDATE,
					title: dto.title || invite.profile.candidateTitle,
					titleOther: dto.titleOther || invite.profile.candidateTitleOther,
					fullName: dto.fullName || invite.profile.candidateFullName,
					gender: dto.gender || invite.profile.candidateGender,
					dateOfBirth,
					email,
					phone,
					emailVerified: true,
					phoneVerified: Boolean(invite.phoneOtpVerifiedAt || invite.otpVerifiedAt),
					phoneCountryCode: invite.profile.candidatePhoneCountryCode || '91',
					contactVerificationDeadline:
						invite.phoneOtpVerifiedAt || invite.otpVerifiedAt || !phone
							? null
							: new Date(Date.now() + 48 * 60 * 60 * 1000),
					passwordHash,
				},
			});

			const profile = await tx.profile.update({
				where: { id: invite.profileId },
				data: {
					candidateUserId: candidate.id,
					isClaimed: true,
					candidateEmail: email,
					candidateEmailVerified: true,
					candidatePhone: phone,
					candidatePhoneVerified: Boolean(invite.phoneOtpVerifiedAt || invite.otpVerifiedAt),
					candidateDateOfBirth: dateOfBirth,
					candidateFullName: dto.fullName || invite.profile.candidateFullName,
					candidateGender: dto.gender || invite.profile.candidateGender,
				},
			});

			await tx.profileInvite.update({
				where: { id: invite.id },
				data: {
					status: InviteStatus.ACCEPTED,
					acceptedAt: new Date(),
				},
			});

			return { candidate, profile };
		});

		return {
			success: true,
			candidateUserId: result.candidate.id,
			profileId: result.profile.id,
			matchingGaps: this.getMatchingFieldGaps(result.profile),
		};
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
				sender: { select: { fullName: true } },
			},
		});

		if (!invite) {
			throw new NotFoundException('Invite not found');
		}

		const expired = invite.expiresAt <= new Date();
		const valid = invite.status === InviteStatus.PENDING && !expired;
		const invitePhone = invite.invitePhone || invite.profile.candidatePhone || null;
		const phoneCountryCode = invite.profile.candidatePhoneCountryCode || '91';
		const emailVerified = Boolean(invite.emailOtpVerifiedAt || invite.otpVerifiedAt);
		const phoneVerified = Boolean(invite.phoneOtpVerifiedAt);
		const requiresPhoneVerification = Boolean(invitePhone);

		return {
			valid,
			status: invite.status,
			expired,
			otpVerified: emailVerified && (!requiresPhoneVerification || phoneVerified),
			emailOtpVerified: emailVerified,
			phoneOtpVerified: phoneVerified,
			requiresPhoneVerification,
			expiresAt: invite.expiresAt,
			inviteEmail: invite.inviteEmail || invite.profile.candidateEmail || null,
			invitePhone,
			invitePhoneCountryCode: phoneCountryCode,
			creatorName: invite.sender?.fullName || null,
			creatorRelation: invite.profile.creatorRelation || null,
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

	private generateOtpCode(): string {
		return String(Math.floor(100000 + Math.random() * 900000));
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
