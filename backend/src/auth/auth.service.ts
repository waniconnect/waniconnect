import {
	BadRequestException,
	Injectable,
	NotFoundException,
	UnauthorizedException,
} from '@nestjs/common';
import {
	InviteStatus,
	OtpPurpose,
	ProfileFor,
	Role,
	User,
} from '@prisma/client';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { randomInt } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { WhatsAppService } from '../whatsapp/whatsapp.service';
import { SignupCreatorDto } from './dto/signup-creator.dto';
import { SignupSelfDto } from './dto/signup-self.dto';

type LoginDto = {
	identifier: string;
	password: string;
};

type SendOtpDto = {
	phone?: string;
	phoneCountryCode?: string;
	email?: string;
	userId?: string;
	purpose?: OtpPurpose;
};

type VerifyOtpDto = {
	phone?: string;
	phoneCountryCode?: string;
	email?: string;
	userId?: string;
	code: string;
	purpose?: OtpPurpose;
};

type CreateStaffDto = {
	fullName: string;
	email?: string;
	phone?: string;
	password: string;
};

type StaffBulkSignupItemResult = {
	index: number;
	status: 'created' | 'failed';
	role?: Role;
	candidateUserId?: string;
	creatorUserId?: string;
	profileId?: string;
	inviteToken?: string;
	error?: string;
};

type StaffBulkSignupItem = {
	profileFor: string;
	profileForOther?: string;
	nameTitle?: string;
	nameTitleOther?: string;
	name?: string;
	email?: string;
	phone?: string;
	gender?: string;
	dob?: string;
	password: string;
	creatorTitle?: string;
	creatorTitleOther?: string;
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
	) {}

	async signupSelf(dto: SignupSelfDto) {
		const email = this.normalizeEmail(dto.email);
		const phone = this.normalizePhone(dto.phone);
		const phoneCountryCode = this.normalizeCountryCode(dto.phoneCountryCode);

		await this.assertPreSignupVerifications(email, phone, phoneCountryCode);

		await this.ensureUniqueUserIdentity(email, phone);

		const passwordHash = await bcrypt.hash(dto.password, 10);
		const dob = this.parseOptionalDate(dto.dob);

		const result = await this.prisma.$transaction(async (tx) => {
			const user = await tx.user.create({
				data: {
					role: Role.CANDIDATE,
					title: dto.nameTitle,
					titleOther: dto.nameTitleOther,
					fullName: dto.name,
					gender: dto.gender,
					dateOfBirth: dob,
					email,
					phone,
					phoneCountryCode,
					emailVerified: true,
					phoneVerified: true,
					passwordHash,
				},
			});

			const profile = await tx.profile.create({
				data: {
					createdByUserId: user.id,
					candidateUserId: user.id,
					profileFor: ProfileFor.SELF,
					candidateTitle: dto.nameTitle,
					candidateTitleOther: dto.nameTitleOther,
					candidateFullName: dto.name,
					candidateEmail: email,
					candidatePhone: phone,
					candidatePhoneCountryCode: phoneCountryCode,
					candidateEmailVerified: true,
					candidatePhoneVerified: true,
					candidateGender: dto.gender,
					candidateDateOfBirth: dob,
					isClaimed: true,
				},
			});

			return { user, profile };
		});

		return {
			user: this.safeUser(result.user),
			profileId: result.profile.id,
			accessToken: await this.signToken(result.user),
		};
	}

	async signupCreator(dto: SignupCreatorDto) {
		const result = await this.createCreatorSignupWithInvite(dto);

		return {
			user: this.safeUser(result.creator),
			profileId: result.profile.id,
			inviteToken: result.invite.token,
			accessToken: await this.signToken(result.creator),
		};
	}

	async login(dto: LoginDto) {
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

		if (!user || user.isBanned || !user.isActive) {
			throw new UnauthorizedException('Invalid credentials');
		}

		const ok = await bcrypt.compare(dto.password, user.passwordHash);
		if (!ok) {
			throw new UnauthorizedException('Invalid credentials');
		}

		if (user.role === Role.ADMIN) {
			throw new UnauthorizedException('Use admin login at /auth/admin/login');
		}

	if (user.role === Role.STAFF) {
		throw new UnauthorizedException('Use staff login at /auth/staff/login');
	}

	if (user.role === Role.COMMUNITY_MANAGER) {
		throw new UnauthorizedException('Use community manager login at /auth/community/login');
	}

	const profileId = await this.findProfileIdForUser(user.id, user.role);

		return {
			user: this.safeUser(user),
			profileId,
			accessToken: await this.signToken(user),
		};
	}

	async adminLogin(dto: LoginDto) {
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

		if (!user || user.isBanned || !user.isActive) {
			throw new UnauthorizedException('Invalid credentials');
		}

		const ok = await bcrypt.compare(dto.password, user.passwordHash);
		if (!ok) {
			throw new UnauthorizedException('Invalid credentials');
		}

		if (user.role !== Role.ADMIN) {
			throw new UnauthorizedException('Admin access required');
		}

		const profileId = await this.findProfileIdForUser(user.id, user.role);

		return {
			user: this.safeUser(user),
			profileId,
			accessToken: await this.signToken(user),
		};
	}

	async staffLogin(dto: LoginDto) {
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

		if (!user || user.isBanned || !user.isActive) {
			throw new UnauthorizedException('Invalid credentials');
		}

		const ok = await bcrypt.compare(dto.password, user.passwordHash);
		if (!ok) {
			throw new UnauthorizedException('Invalid credentials');
		}

		if (user.role !== Role.STAFF) {
			throw new UnauthorizedException('Staff access required');
		}

		const profileId = await this.findProfileIdForUser(user.id, user.role);

		return {
			user: this.safeUser(user),
			profileId,
			accessToken: await this.signToken(user),
		};
	}

	async communityManagerLogin(dto: LoginDto) {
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

		if (!user || user.isBanned || !user.isActive) {
			throw new UnauthorizedException('Invalid credentials');
		}

		const ok = await bcrypt.compare(dto.password, user.passwordHash);
		if (!ok) {
			throw new UnauthorizedException('Invalid credentials');
		}

		if (user.role !== Role.COMMUNITY_MANAGER) {
			throw new UnauthorizedException('Community manager access required');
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
			throw new UnauthorizedException('No community organization linked to this account');
		}
		if (ownsOrg && !ownsOrg.isActive) {
			throw new UnauthorizedException('Community organization is deactivated');
		}

		return {
			user: this.safeUser(user),
			profileId: null,
			accessToken: await this.signToken(user),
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
						nameTitle: item.nameTitle,
						nameTitleOther: item.nameTitleOther,
						name: item.name!,
						email: item.email!,
						phone: item.phone!,
						gender: item.gender,
						dob: item.dob,
						password: item.password,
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
							creatorTitle: item.creatorTitle,
							creatorTitleOther: item.creatorTitleOther,
							creatorName: item.creatorName!,
							creatorPhone: item.creatorPhone!,
							creatorEmail: item.creatorEmail!,
							creatorGender: item.creatorGender,
							creatorRelation: item.creatorRelation,
							password: item.password,
							profileFor: item.profileFor,
							profileForOther: item.profileForOther,
							nameTitle: item.nameTitle,
							nameTitleOther: item.nameTitleOther,
							name: item.name?.trim() || 'Pending Candidate',
							phone: item.phone,
							email: item.email,
							gender: item.gender,
							dob: item.dob,
						},
						{ enforceCandidateVerification: false },
					);
					results.push({
						index,
						status: 'created',
						role: Role.CREATOR,
						creatorUserId: result.creator.id,
						profileId: result.profile.id,
						inviteToken: result.invite.token,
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

	async sendOtp(dto: SendOtpDto) {
		if (!dto.userId && !dto.phone && !dto.email) {
			throw new BadRequestException('phone, email, or userId is required');
		}

		if (dto.phone && dto.email) {
			throw new BadRequestException('Send email or phone OTP separately');
		}

		const code = this.generateOtpCode();
		const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

		if (dto.userId) {
			const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
			if (!user) throw new NotFoundException('User not found');
			if (!dto.email && !dto.phone) {
				throw new BadRequestException('Email or phone is required to deliver the OTP');
			}

			const purpose = dto.purpose
				|| (dto.email ? OtpPurpose.EMAIL_VERIFY : OtpPurpose.PHONE_VERIFY);
			await this.assertOtpSendRateLimit({ userId: dto.userId, purpose });

			const otpRecord = await this.prisma.otpCode.create({
				data: { userId: dto.userId, purpose, code, expiresAt },
			});

			try {
				if (dto.email) {
					await this.emailService.sendOtpEmail(this.normalizeEmail(dto.email), code);
					return { success: true, message: 'OTP sent' };
				}
				const phone = this.normalizePhone(dto.phone!);
				const phoneCountryCode = this.normalizeCountryCode(dto.phoneCountryCode);
				const sendResult = await this.whatsAppService.sendOtp({
					toE164: this.whatsAppService.buildE164(phoneCountryCode, phone),
					code,
				});
				return {
					success: true,
					message: sendResult.usedDevBypass
						? 'OTP generated (WhatsApp not ready — use Dev OTP)'
						: 'OTP sent',
					...(sendResult.usedDevBypass ? { devOtp: code } : {}),
				};
			} catch (error) {
				await this.prisma.otpCode.deleteMany({ where: { id: otpRecord.id } });
				throw error;
			}
		}

		if (dto.email) {
			const email = this.normalizeEmail(dto.email);
			const purpose = dto.purpose || OtpPurpose.EMAIL_VERIFY;

			await this.assertOtpSendRateLimit({ email });

			const otpRecord = await this.prisma.otpCode.create({
				data: { email, purpose, code, expiresAt },
			});
			try {
				await this.emailService.sendOtpEmail(email, code);
			} catch (error) {
				await this.prisma.otpCode.deleteMany({ where: { id: otpRecord.id } });
				throw error;
			}

			return { success: true, message: 'OTP sent' };
		}

		if (dto.phone) {
			const phone = this.normalizePhone(dto.phone);
			const phoneCountryCode = this.normalizeCountryCode(dto.phoneCountryCode);
			const purpose = dto.purpose || OtpPurpose.PHONE_VERIFY;
			const toE164 = this.whatsAppService.buildE164(phoneCountryCode, phone);

			await this.assertOtpSendRateLimit({ phone, phoneCountryCode });

			const otpRecord = await this.prisma.otpCode.create({
				data: { phone, phoneCountryCode, purpose, code, expiresAt },
			});

			let sendResult;
			try {
				sendResult = await this.whatsAppService.sendOtp({
					toE164,
					code,
				});
			} catch (error) {
				await this.prisma.otpCode.deleteMany({ where: { id: otpRecord.id } });
				throw error;
			}

			const response: { success: boolean; message: string; devOtp?: string } = {
				success: true,
				message: sendResult.usedDevBypass
					? 'OTP generated (WhatsApp not ready — use Dev OTP)'
					: 'OTP sent via WhatsApp',
			};

			if (sendResult.usedDevBypass) {
				response.devOtp = code;
			}

			return response;
		}

		throw new BadRequestException('Email or phone is required for OTP verification');
	}

	async verifyOtp(dto: VerifyOtpDto) {
		if (!dto.userId && !dto.phone && !dto.email) {
			throw new BadRequestException('phone, email, or userId is required');
		}

		const phone = dto.phone ? this.normalizePhone(dto.phone) : undefined;
		const phoneCountryCode = dto.phone
			? this.normalizeCountryCode(dto.phoneCountryCode)
			: undefined;
		const email = dto.email ? this.normalizeEmail(dto.email) : undefined;

		const purpose = dto.purpose
			|| (email ? OtpPurpose.EMAIL_VERIFY : OtpPurpose.PHONE_VERIFY);

		let whereClause: object;
		if (dto.userId) {
			whereClause = {
				userId: dto.userId,
				purpose,
				code: dto.code,
				used: false,
				expiresAt: { gt: new Date() },
			};
		} else if (email) {
			whereClause = {
				email,
				purpose,
				code: dto.code,
				used: false,
				expiresAt: { gt: new Date() },
			};
		} else {
			whereClause = {
				phone,
				phoneCountryCode,
				purpose,
				code: dto.code,
				used: false,
				expiresAt: { gt: new Date() },
			};
		}

		const otp = await this.prisma.otpCode.findFirst({
			where: whereClause,
			orderBy: { createdAt: 'desc' },
		});

		if (!otp) {
			throw new BadRequestException('Invalid or expired OTP');
		}

		await this.prisma.otpCode.update({
			where: { id: otp.id },
			data: { used: true },
		});

		if (dto.userId) {
			if (purpose === OtpPurpose.PHONE_VERIFY) {
				await this.prisma.user.update({
					where: { id: dto.userId },
					data: { phoneVerified: true },
				});
			}
			if (purpose === OtpPurpose.EMAIL_VERIFY) {
				await this.prisma.user.update({
					where: { id: dto.userId },
					data: { emailVerified: true },
				});
			}
		}

		return { success: true, message: 'OTP verified' };
	}

	/**
	 * Step 1 of forgot-password flow.
	 * Looks up a user by email, generates a PASSWORD_RESET OTP, and delivers it
	 * via email only (no SMS in current environment).
	 */
	async sendPasswordResetOtp(dto: { identifier: string }) {
		const identifier = dto.identifier?.trim();
		if (!identifier) {
			throw new BadRequestException('Email is required');
		}

		if (!identifier.includes('@')) {
			throw new BadRequestException('Please enter a valid email address');
		}

		const email = this.normalizeEmail(identifier);
		try {
			await this.assertOtpSendRateLimit({
				email,
				purpose: OtpPurpose.PASSWORD_RESET,
			});
		} catch {
			return { success: true, message: 'If that account exists, an OTP has been sent.' };
		}

		const user = await this.prisma.user.findFirst({
			where: {
				email,
			},
		});

		// Always return success to prevent user enumeration attacks
		if (!user || user.isBanned || !user.isActive) {
			return { success: true, message: 'If that account exists, an OTP has been sent.' };
		}

		const code = this.generateOtpCode();
		const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

		const otpRecord = await this.prisma.otpCode.create({
			data: {
				userId: user.id,
				email,
				purpose: OtpPurpose.PASSWORD_RESET,
				code,
				expiresAt,
			},
		});

		try {
			await this.emailService.sendPasswordResetEmail(email, code);
		} catch (error) {
			await this.prisma.otpCode.deleteMany({ where: { id: otpRecord.id } });
			throw error;
		}

		return { success: true, message: 'If that account exists, an OTP has been sent.' };
	}

	/**
	 * Step 2 of forgot-password flow (atomic verify + reset).
	 * Verifies the PASSWORD_RESET OTP and updates the password in one transaction.
	 */
	async resetPassword(dto: { identifier: string; code: string; newPassword: string }) {
		const identifier = dto.identifier?.trim();
		if (!identifier || !dto.code || !dto.newPassword) {
			throw new BadRequestException('identifier, code, and newPassword are required');
		}
		if (!identifier.includes('@')) {
			throw new BadRequestException('Please enter a valid email address');
		}
		if (dto.newPassword.length < 8) {
			throw new BadRequestException('Password must be at least 8 characters');
		}

		const email = this.normalizeEmail(identifier);

		const user = await this.prisma.user.findFirst({
			where: {
				email,
			},
		});

		if (!user || user.isBanned || !user.isActive) {
			throw new UnauthorizedException('Invalid or expired reset code');
		}

		const otpRecord = await this.prisma.otpCode.findFirst({
			where: {
				userId: user.id,
				email,
				purpose: OtpPurpose.PASSWORD_RESET,
				code: dto.code,
				used: false,
				expiresAt: { gt: new Date() },
			},
			orderBy: { createdAt: 'desc' },
		});

		if (!otpRecord) {
			throw new UnauthorizedException('Invalid or expired reset code');
		}

		const passwordHash = await bcrypt.hash(dto.newPassword, 10);

		await this.prisma.$transaction([
			this.prisma.otpCode.update({
				where: { id: otpRecord.id },
				data: { used: true },
			}),
			this.prisma.user.update({
				where: { id: user.id },
				data: { passwordHash },
			}),
		]);

		return { success: true, message: 'Password reset successfully' };
	}

	async createStaffUser(dto: CreateStaffDto) {
		if (!dto.email && !dto.phone) {
			throw new BadRequestException('Either email or phone is required');
		}

		const email = this.normalizeOptionalEmail(dto.email);
		const phone = this.normalizeOptionalPhone(dto.phone);

		await this.ensureUniqueUserIdentity(email, phone);

		const passwordHash = await bcrypt.hash(dto.password, 10);
		const user = await this.prisma.user.create({
			data: {
				role: Role.STAFF,
				fullName: dto.fullName,
				email,
				phone,
				passwordHash,
			},
		});

		return {
			user: this.safeUser(user),
			accessToken: await this.signToken(user),
		};
	}

	private async createCreatorSignupWithInvite(
		dto: {
			creatorTitle?: string;
			creatorTitleOther?: string;
			creatorName: string;
			creatorPhone: string;
			creatorPhoneCountryCode?: string;
			creatorEmail: string;
			creatorGender?: string;
			creatorRelation?: string;
			password: string;
			profileFor: string;
			profileForOther?: string;
			nameTitle?: string;
			nameTitleOther?: string;
			name: string;
			phone?: string;
			phoneCountryCode?: string;
			email?: string;
			gender?: string;
			dob?: string;
		},
		options: { enforceCandidateVerification?: boolean } = {},
	) {
		if (dto.profileFor === 'Self') {
			throw new BadRequestException(
				'Self profile should use /auth/signup/self endpoint',
			);
		}

		const creatorEmail = this.normalizeEmail(dto.creatorEmail);
		const creatorPhone = this.normalizePhone(dto.creatorPhone);
		const creatorPhoneCountryCode = this.normalizeCountryCode(dto.creatorPhoneCountryCode);

		await this.assertPreSignupVerifications(
			creatorEmail,
			creatorPhone,
			creatorPhoneCountryCode,
		);

		await this.ensureUniqueUserIdentity(creatorEmail, creatorPhone);

		const candidateEmail = this.normalizeOptionalEmail(dto.email);
		const candidatePhone = this.normalizeOptionalPhone(dto.phone);
		const candidatePhoneCountryCode = dto.phone
			? this.normalizeCountryCode(dto.phoneCountryCode)
			: null;
		const enforceCandidateVerification = options.enforceCandidateVerification !== false;
		if (enforceCandidateVerification) {
			if (!candidateEmail || !candidatePhone || !candidatePhoneCountryCode) {
				throw new BadRequestException(
					'Candidate email and phone are required and must be verified',
				);
			}
			await this.assertPreSignupVerifications(
				candidateEmail,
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

		const passwordHash = await bcrypt.hash(dto.password, 10);
		const profileFor = PROFILE_FOR_MAP[dto.profileFor] || ProfileFor.OTHER;

		const result = await this.prisma.$transaction(async (tx) => {
			const creator = await tx.user.create({
				data: {
					role: Role.CREATOR,
					title: dto.creatorTitle,
					titleOther: dto.creatorTitleOther,
					fullName: dto.creatorName,
					gender: dto.creatorGender,
					email: creatorEmail,
					phone: creatorPhone,
					phoneCountryCode: creatorPhoneCountryCode,
					emailVerified: true,
					phoneVerified: true,
					passwordHash,
				},
			});

			const profile = await tx.profile.create({
				data: {
					createdByUserId: creator.id,
					profileFor,
					profileForOther: dto.profileForOther,
					creatorRelation: dto.creatorRelation,
					candidateTitle: dto.nameTitle,
					candidateTitleOther: dto.nameTitleOther,
					candidateFullName: dto.name,
					candidateEmail,
					candidatePhone,
					candidatePhoneCountryCode,
					candidateEmailVerified: enforceCandidateVerification,
					candidatePhoneVerified: enforceCandidateVerification,
					candidateGender: dto.gender,
					candidateDateOfBirth: candidateDob,
					isClaimed: false,
				},
			});

			const invite = await tx.profileInvite.create({
				data: {
					senderId: creator.id,
					profileId: profile.id,
					status: InviteStatus.PENDING,
					invitePhone: candidatePhone,
					inviteEmail: candidateEmail,
					expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
				},
			});

			return { creator, profile, invite };
		});

		if (result.invite.inviteEmail) {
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
		}

		return result;
	}

	private validateSelfBulkRow(item: StaffBulkSignupItem): void {
		if (!item.name?.trim()) {
			throw new BadRequestException('Candidate name is required for Self flow');
		}
		if (!item.email?.trim()) {
			throw new BadRequestException('Candidate email is required for Self flow');
		}
		if (!item.phone?.trim()) {
			throw new BadRequestException('Candidate phone is required for Self flow');
		}
		if (!item.password || item.password.length < 8) {
			throw new BadRequestException('Password must be at least 8 characters');
		}
	}

	private validateCreatorBulkRow(item: StaffBulkSignupItem): void {
		if (!item.creatorName?.trim()) {
			throw new BadRequestException('Creator name is required for creator flow');
		}
		if (!item.creatorEmail?.trim()) {
			throw new BadRequestException('Creator email is required for creator flow');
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
		if (!item.password || item.password.length < 8) {
			throw new BadRequestException('Password must be at least 8 characters');
		}
	}

	private async signToken(user: User): Promise<string> {
		return this.jwtService.signAsync({ sub: user.id, role: user.role });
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
		return value.replace(/\D/g, '');
	}

	private normalizeCountryCode(value?: string | null): string {
		const digits = (value || '91').replace(/\D/g, '');
		return digits || '91';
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

	private async assertPreSignupVerifications(
		email: string,
		phone: string,
		phoneCountryCode: string,
	) {
		const since = new Date(Date.now() - 15 * 60 * 1000);

		const emailProof = await this.prisma.otpCode.findFirst({
			where: {
				email,
				purpose: OtpPurpose.EMAIL_VERIFY,
				used: true,
				createdAt: { gte: since },
			},
			orderBy: { createdAt: 'desc' },
		});

		if (!emailProof) {
			throw new BadRequestException(
				'Please verify your email OTP before creating an account.',
			);
		}

		const phoneProof = await this.prisma.otpCode.findFirst({
			where: {
				phone,
				phoneCountryCode,
				purpose: OtpPurpose.PHONE_VERIFY,
				used: true,
				createdAt: { gte: since },
			},
			orderBy: { createdAt: 'desc' },
		});

		if (!phoneProof) {
			throw new BadRequestException(
				'Please verify your WhatsApp OTP before creating an account.',
			);
		}
	}

	private safeUser(user: User) {
		const { passwordHash, ...safe } = user;
		return safe;
	}
}