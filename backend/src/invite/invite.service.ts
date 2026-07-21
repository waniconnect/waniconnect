import {
	BadRequestException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { InviteStatus, Role } from '../prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { AcceptInviteDto } from './dto/accept-invite.dto';
import { SendInviteDto } from './dto/send-invite.dto';

@Injectable()
export class InviteService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly emailService: EmailService,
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
				'Candidate email is required for invite delivery (SMS is disabled)',
			);
		}

		const expiresAt = new Date(
			Date.now() + (dto.expiresInHours || 24 * 7) * 60 * 60 * 1000,
		);

		const invite = await this.prisma.profileInvite.upsert({
			where: { profileId: dto.profileId },
			create: {
				senderId,
				profileId: dto.profileId,
				status: InviteStatus.PENDING,
				invitePhone,
				inviteEmail,
				expiresAt,
			},
			update: {
				status: InviteStatus.PENDING,
				invitePhone,
				inviteEmail,
				otpVerifiedAt: null,
				expiresAt,
				acceptedAt: null,
			},
		});

		await this.prisma.inviteOtp.deleteMany({ where: { inviteId: invite.id } });

		const frontendBaseUrl =
			process.env.FRONTEND_BASE_URL ||
			process.env.FRONTEND_URL ||
			'http://localhost:3000';
		const inviteSlug = this.buildInviteSlug(
			profile.candidateFullName,
			sender?.fullName,
		);
		const inviteUrl = `${frontendBaseUrl}/invite/${inviteSlug}?t=${encodeURIComponent(invite.token)}`;

		await this.emailService.sendCandidateInviteEmail({
			to: invite.inviteEmail ?? '',
			inviteUrl,
			candidateName: profile.candidateFullName,
			creatorName: sender?.fullName || undefined,
			expiresAt: invite.expiresAt,
		});

		return {
			success: true,
			token: invite.token,
			expiresAt: invite.expiresAt,
		};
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

	async sendInviteOtp(token: string) {
		const invite = await this.prisma.profileInvite.findUnique({
			where: { token },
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
		if (!invite.inviteEmail) {
			throw new BadRequestException(
				'Invite email is missing. Email OTP is required for invite verification.',
			);
		}
		const recentCount = await this.prisma.inviteOtp.count({
			where: {
				inviteId: invite.id,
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
				code,
				expiresAt: new Date(Date.now() + 10 * 60 * 1000),
			},
		});

		try {
			await this.emailService.sendInviteOtpEmail(invite.inviteEmail, code);
		} catch (error) {
			await this.prisma.inviteOtp.deleteMany({ where: { id: otpRecord.id } });
			throw error;
		}

		return {
			success: true,
			message: 'Invite OTP generated',
			...(process.env.NODE_ENV === 'production' ? {} : { otpCode: code }),
		};
	}

	async verifyInviteOtp(token: string, code: string) {
		const invite = await this.prisma.profileInvite.findUnique({
			where: { token },
		});

		if (!invite) {
			throw new NotFoundException('Invite not found');
		}

		if (invite.status !== InviteStatus.PENDING || invite.expiresAt <= new Date()) {
			throw new BadRequestException('Invite is invalid or expired');
		}

		const otp = await this.prisma.inviteOtp.findFirst({
			where: {
				inviteId: invite.id,
				code,
				used: false,
				expiresAt: { gt: new Date() },
			},
			orderBy: { createdAt: 'desc' },
		});

		if (!otp) {
			throw new BadRequestException('Invalid or expired OTP');
		}

		await this.prisma.$transaction(async (tx) => {
			await tx.inviteOtp.update({
				where: { id: otp.id },
				data: { used: true },
			});

			await tx.profileInvite.update({
				where: { id: invite.id },
				data: { otpVerifiedAt: new Date() },
			});
		});

		return { success: true, message: 'Invite OTP verified' };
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

		if (!invite.otpVerifiedAt) {
			throw new BadRequestException(
				'Please verify OTP before creating candidate login',
			);
		}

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
					phoneVerified: invite.profile.candidatePhoneVerified,
					contactVerificationDeadline: invite.profile.candidatePhoneVerified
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
		};
	}

	async validateToken(token: string) {
		const invite = await this.prisma.profileInvite.findUnique({
			where: { token },
			include: { profile: true },
		});

		if (!invite) {
			throw new NotFoundException('Invite not found');
		}

		const expired = invite.expiresAt <= new Date();
		const valid = invite.status === InviteStatus.PENDING && !expired;

		return {
			valid,
			status: invite.status,
			expired,
			otpVerified: Boolean(invite.otpVerifiedAt),
			expiresAt: invite.expiresAt,
			profile: {
				id: invite.profile.id,
				candidateFullName: invite.profile.candidateFullName,
				profileFor: invite.profile.profileFor,
			},
		};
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
