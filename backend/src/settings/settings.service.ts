import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InteractionType, OtpPurpose, PhotoVisibility, Role } from '../prisma/client';
import { normalizePhotoVisibility } from '../common/photo-visibility.util';
import * as bcrypt from 'bcryptjs';
import { randomInt } from 'crypto';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { AuthService } from '../auth/auth.service';
import { AuthSessionService } from '../auth/auth-session.service';
import { hashOtpCode, otpCodesMatch, OTP_MAX_ATTEMPTS } from '../auth/otp-security';
import { PrismaService } from '../prisma/prisma.service';
import { WhatsAppService } from '../whatsapp/whatsapp.service';
import { ChangeSettingsPasswordDto } from './dto/change-settings-password.dto';
import {
  ConfirmContactVerifyDto,
  ConfirmPhoneChangeDto,
  RequestEmailChangeDto,
  RequestPhoneChangeDto,
} from './dto/request-contact-change.dto';
import { UpdateSettingsAccountDto } from './dto/update-settings-account.dto';
import { UpdateSettingsPreferencesDto } from './dto/update-settings-preferences.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';
import { CURRENT_POLICY_VERSION } from '../common/consent.util';
import { WithdrawConsentDto } from './dto/withdraw-consent.dto';
import { UploadService } from '../upload/upload.service';

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly authSessions: AuthSessionService,
    private readonly whatsAppService: WhatsAppService,
    private readonly uploadService: UploadService,
  ) {}

  async getSettingsOverview(actor: AuthenticatedUser) {
    const context = await this.getContext(actor);
    const { user, profile } = context;
    const settings = await this.expirePausedIfNeeded(user.id, context.settings);
    const [blockedUsersCount, reportedUsersCount, hiddenUsersCount, activeConsents] = await Promise.all([
      this.prisma.profileBlock.count({
        where: { blockerUserId: actor.userId },
      }),
      this.prisma.profileReport.count({
        where: { reporterUserId: actor.userId },
      }),
      this.prisma.profileInteraction.count({
        where: {
          actorUserId: actor.userId,
          type: InteractionType.SKIP,
        },
      }),
      this.prisma.consentRecord.findMany({
        where: { userId: actor.userId, withdrawnAt: null },
        orderBy: { acceptedAt: 'desc' },
        take: 40,
      }),
    ]);

    return {
      account: {
        fullName: user.fullName || profile?.candidateFullName || '',
        email: user.email || profile?.candidateEmail || '',
        phone: user.phone || profile?.candidatePhone || '',
        phoneCountryCode: user.phoneCountryCode || profile?.candidatePhoneCountryCode || '91',
        emailVerified: Boolean(user.emailVerified),
        phoneVerified: Boolean(user.phoneVerified),
        pendingEmail: user.pendingEmail || null,
        pendingPhone: user.pendingPhone || null,
        pendingPhoneCountryCode: user.pendingPhoneCountryCode || null,
        about: profile?.about || '',
        memberSince: user.createdAt,
        plan: 'Free',
      },
      preferences: this.mapPreferences(settings),
      consent: {
        policyVersion: CURRENT_POLICY_VERSION,
        active: activeConsents.length > 0,
        purposes: activeConsents.map((row) => ({
          purpose: row.purpose,
          policyVersion: row.policyVersion,
          acceptedAt: row.acceptedAt,
          source: row.source,
        })),
      },
      metadata: {
        role: user.role,
        profileId: profile?.id || null,
        hasPassword: Boolean(user.passwordHash),
        blockedUsersCount,
        reportedUsersCount,
        hiddenUsersCount,
      },
    };
  }

  /**
   * DPDP: withdraw consent as easily as it was given.
   * Hides the profile from matching and marks all purpose consents withdrawn.
   * Full erasure remains available via Delete Account.
   */
  async withdrawConsent(actor: AuthenticatedUser, _dto: WithdrawConsentDto = {}) {
    await this.getContext(actor);
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      await tx.consentRecord.updateMany({
        where: { userId: actor.userId, withdrawnAt: null },
        data: { withdrawnAt: now },
      });

      await tx.userSettings.upsert({
        where: { userId: actor.userId },
        create: {
          userId: actor.userId,
          profileVisible: false,
        },
        update: {
          profileVisible: false,
        },
      });
    });

    return {
      success: true,
      message:
        'Consent withdrawn. Your profile is hidden from matching. Delete your account from Settings if you want your data erased.',
      withdrawnAt: now.toISOString(),
    };
  }

  /**
   * Self-serve personal-data export for the Data Principal (DPDP access / product download).
   * Human-readable summary of *their* data — no internal DB IDs, no other users' profile IDs.
   */
  async exportMyData(actor: AuthenticatedUser) {
    const context = await this.getContext(actor);
    const { user, profile, settings } = context;

    const profileForExport = profile
      ? await this.prisma.profile.findUnique({
          where: { id: profile.id },
          select: {
            candidateFullName: true,
            candidateFirstName: true,
            candidateLastName: true,
            candidateEmail: true,
            candidatePhone: true,
            candidatePhoneCountryCode: true,
            candidateGender: true,
            candidateDateOfBirth: true,
            about: true,
            expectations: true,
            community: true,
            maritalStatus: true,
            occupation: true,
            currentCity: true,
            currentState: true,
            currentCountry: true,
            verificationStatus: true,
            verificationSubmittedAt: true,
            verificationReviewedAt: true,
            profileFor: true,
            createdAt: true,
            updatedAt: true,
            _count: { select: { photos: true } },
          },
        })
      : null;

    const [interactions, consents, closures, visitsGiven] = await Promise.all([
      this.prisma.profileInteraction.findMany({
        where: { actorUserId: actor.userId },
        select: {
          type: true,
          createdAt: true,
          updatedAt: true,
          targetProfile: {
            select: { candidateFullName: true, candidateFirstName: true },
          },
        },
        orderBy: { updatedAt: 'desc' },
        take: 2000,
      }),
      this.prisma.consentRecord.findMany({
        where: { userId: actor.userId },
        orderBy: { acceptedAt: 'desc' },
      }),
      this.prisma.accountClosureEvent.findMany({
        where: { userId: actor.userId },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      this.prisma.profileVisit.findMany({
        where: { viewerUserId: actor.userId },
        select: {
          viewedAt: true,
          targetProfile: {
            select: { candidateFullName: true, candidateFirstName: true },
          },
        },
        orderBy: { viewedAt: 'desc' },
        take: 500,
      }),
    ]);

    const displayName = (row: {
      candidateFullName?: string | null;
      candidateFirstName?: string | null;
    } | null | undefined) => {
      const full = String(row?.candidateFullName || '').trim();
      if (full) return full;
      const first = String(row?.candidateFirstName || '').trim();
      return first || 'A Wani Connect member';
    };

    return {
      title: 'Wani Connect — My Data',
      documentType: 'account_and_profile_export',
      exportedAt: new Date().toISOString(),
      policyVersion: CURRENT_POLICY_VERSION,
      account: {
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: user.fullName,
        gender: user.gender,
        dateOfBirth: user.dateOfBirth,
        email: user.email,
        phone: user.phone,
        phoneCountryCode: user.phoneCountryCode,
        emailVerified: Boolean(user.emailVerified),
        phoneVerified: Boolean(user.phoneVerified),
        memberSince: user.createdAt,
      },
      profile: profileForExport
        ? {
            displayName: displayName(profileForExport),
            firstName: profileForExport.candidateFirstName,
            lastName: profileForExport.candidateLastName,
            emailOnProfile: profileForExport.candidateEmail,
            phoneOnProfile: profileForExport.candidatePhone,
            phoneCountryCode: profileForExport.candidatePhoneCountryCode,
            gender: profileForExport.candidateGender,
            dateOfBirth: profileForExport.candidateDateOfBirth,
            about: profileForExport.about,
            expectations: profileForExport.expectations,
            community: profileForExport.community,
            maritalStatus: profileForExport.maritalStatus,
            occupation: profileForExport.occupation,
            location: {
              city: profileForExport.currentCity,
              state: profileForExport.currentState,
              country: profileForExport.currentCountry,
            },
            profileFor: profileForExport.profileFor,
            photoCount: profileForExport._count?.photos ?? 0,
            profileCreatedAt: profileForExport.createdAt,
            profileUpdatedAt: profileForExport.updatedAt,
          }
        : null,
      verification: profileForExport
        ? {
            status: profileForExport.verificationStatus,
            submittedAt: profileForExport.verificationSubmittedAt,
            reviewedAt: profileForExport.verificationReviewedAt,
            note:
              'Identity-document files (if any were ever uploaded) are not included. Status only.',
          }
        : null,
      settings: this.mapPreferences(settings),
      activity: {
        interactions: interactions.map((row) => ({
          type: row.type,
          typeLabel: this.interactionTypeLabel(row.type),
          withMember: displayName(row.targetProfile),
          date: this.toDateOnly(row.updatedAt || row.createdAt),
          at: row.updatedAt || row.createdAt,
        })),
        profilesViewed: visitsGiven.map((row) => ({
          member: displayName(row.targetProfile),
          date: this.toDateOnly(row.viewedAt),
          viewedAt: row.viewedAt,
        })),
      },
      consentHistory: consents.map((row) => ({
        purpose: row.purpose,
        purposeLabel: this.consentPurposeLabel(row.purpose),
        policyVersion: row.policyVersion,
        acceptedAt: row.acceptedAt,
        withdrawnAt: row.withdrawnAt,
        status: row.withdrawnAt ? 'Withdrawn' : 'Active',
        source: row.source,
      })),
      accountClosureEvents: closures.map((row) => ({
        action: row.action,
        reasonCode: row.reasonCode,
        createdAt: row.createdAt,
      })),
      dataSharing: {
        note:
          'Categories of processors/service providers that may process your data to run the Service (not a list of other members).',
        processors: [
          {
            category: 'Hosting & database',
            purpose: 'Run the app and store your account/profile securely',
          },
          {
            category: 'Email delivery (e.g. Resend)',
            purpose: 'Transactional email such as verification links',
          },
          {
            category: 'WhatsApp Business messaging',
            purpose: 'OTP and invite delivery you request or that is required for the Service',
          },
          {
            category: 'File storage (e.g. AWS S3)',
            purpose: 'Store photos and limited verification files when that feature is used',
          },
          {
            category: 'Optional biodata assist (e.g. Google Vertex/Gemini)',
            purpose: 'Suggest profile fields from a biodata you upload; you confirm before saving',
          },
          {
            category: 'App stores / payment processors (when you purchase)',
            purpose: 'Subscriptions and purchase restore',
          },
        ],
      },
      notes: [
        'This file is an account & profile data export for your use under DPDP access rights — not a raw database dump.',
        'Internal database IDs and other members’ profile IDs are intentionally omitted.',
        'Chat message bodies are not included in this download yet. Ask support@waniconnect.com or privacy@waniconnect.in if you need help accessing your messages.',
        'Photos are not embedded here; download them from Edit Profile while your account is active.',
        'For full erasure, use Delete Account in Settings.',
      ],
    };
  }

  private toDateOnly(value: Date | string | null | undefined): string | null {
    if (!value) return null;
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString().slice(0, 10);
  }

  private interactionTypeLabel(type: string): string {
    switch (String(type || '').toUpperCase()) {
      case 'INTEREST':
        return 'Interest sent';
      case 'LIKE':
        return 'Liked';
      case 'SHORTLIST':
        return 'Shortlisted';
      case 'SKIP':
        return 'Skipped / hidden';
      case 'DENY':
        return 'Declined';
      default:
        return String(type || 'Activity');
    }
  }

  private consentPurposeLabel(purpose: string): string {
    switch (String(purpose || '').toUpperCase()) {
      case 'ACCOUNT':
        return 'Account processing';
      case 'MATCHING_DISPLAY':
        return 'Profile matching & display';
      case 'MESSAGING':
        return 'Messaging';
      case 'PHOTO_PUBLIC':
        return 'Photo visibility on the Service';
      case 'PRIVACY_POLICY':
        return 'Privacy Policy acknowledgement';
      case 'TERMS':
        return 'Consumer Terms acknowledgement';
      case 'USAGE_POLICY':
        return 'Usage Policy acknowledgement';
      default:
        return String(purpose || 'Consent');
    }
  }

  async getReportedUsers(actor: AuthenticatedUser) {
    const items = await this.prisma.profileReport.findMany({
      where: { reporterUserId: actor.userId },
      orderBy: { createdAt: 'desc' },
      select: {
        reason: true,
        createdAt: true,
        isResolved: true,
        targetProfile: {
          select: {
            id: true,
            candidateFullName: true,
            currentCity: true,
            nativePlace: true,
            occupation: true,
            photos: {
              orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
              take: 1,
              select: { url: true },
            },
          },
        },
      },
    });

    return {
      count: items.length,
      items: items.map((entry) => ({
        profileId: entry.targetProfile.id,
        fullName: entry.targetProfile.candidateFullName || 'Unknown User',
        location: entry.targetProfile.currentCity || entry.targetProfile.nativePlace || '',
        occupation: entry.targetProfile.occupation || '',
        photoUrl: entry.targetProfile.photos[0]?.url || null,
        reason: entry.reason,
        isResolved: entry.isResolved,
        reportedAt: entry.createdAt,
      })),
    };
  }

  async getHiddenUsers(actor: AuthenticatedUser) {
    const items = await this.prisma.profileInteraction.findMany({
      where: {
        actorUserId: actor.userId,
        type: InteractionType.SKIP,
      },
      orderBy: { updatedAt: 'desc' },
      select: {
        createdAt: true,
        updatedAt: true,
        targetProfile: {
          select: {
            id: true,
            candidateFullName: true,
            currentCity: true,
            nativePlace: true,
            occupation: true,
            photos: {
              orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
              take: 1,
              select: { url: true },
            },
          },
        },
      },
    });

    return {
      count: items.length,
      items: items.map((entry) => ({
        profileId: entry.targetProfile.id,
        fullName: entry.targetProfile.candidateFullName || 'Unknown User',
        location: entry.targetProfile.currentCity || entry.targetProfile.nativePlace || '',
        occupation: entry.targetProfile.occupation || '',
        photoUrl: entry.targetProfile.photos[0]?.url || null,
        hiddenAt: entry.updatedAt || entry.createdAt,
      })),
    };
  }

  async updateAccount(actor: AuthenticatedUser, dto: UpdateSettingsAccountDto) {
    const { user, profile } = await this.getContext(actor);

    const cleanEmail = dto.email?.trim().toLowerCase();
    const cleanPhone = dto.phone?.replace(/\D/g, '');

    if (cleanEmail && cleanEmail !== (user.email || '').toLowerCase()) {
      throw new BadRequestException(
        'Email can only be changed with OTP verification. Use contact change endpoints.',
      );
    }

    if (cleanPhone && cleanPhone !== (user.phone || '').replace(/\D/g, '')) {
      throw new BadRequestException(
        'Phone can only be changed with OTP verification. Use contact change endpoints.',
      );
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        fullName: dto.fullName?.trim() || undefined,
      },
    });

    if (profile && dto.about !== undefined) {
      await this.prisma.profile.update({
        where: { id: profile.id },
        data: { about: dto.about },
      });
    }

    return {
      user: this.safeUser(updatedUser),
      profileId: profile?.id || null,
    };
  }

  async requestEmailChange(actor: AuthenticatedUser, dto: RequestEmailChangeDto) {
    const { user } = await this.getContext(actor);
    const email = dto.email.trim().toLowerCase();

    if (email === (user.email || '').toLowerCase()) {
      throw new BadRequestException('This is already your current email');
    }

    const conflict = await this.prisma.user.findFirst({
      where: { email, NOT: { id: user.id } },
      select: { id: true },
    });
    if (conflict) {
      throw new BadRequestException('Email already in use');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { pendingEmail: email },
    });

    const sent = await this.authService.issueAndSendEmailVerification(user.id, {
      toEmail: email,
      forPendingChange: true,
    });

    return {
      success: true,
      message: `We sent a verification link to ${email}. Open it to finish updating your email.`,
      pendingEmail: email,
      expiresAt: sent.expiresAt,
    };
  }

  async requestPhoneChange(actor: AuthenticatedUser, dto: RequestPhoneChangeDto) {
    const { user } = await this.getContext(actor);
    const phone = dto.phone.replace(/\D/g, '');
    const phoneCountryCode = this.normalizeCountryCode(dto.phoneCountryCode);
    const toE164 = this.whatsAppService.buildE164(phoneCountryCode, phone);

    if (
      phone === (user.phone || '').replace(/\D/g, '')
      && phoneCountryCode === this.normalizeCountryCode(user.phoneCountryCode)
    ) {
      throw new BadRequestException('This is already your current phone number');
    }

    const conflict = await this.prisma.user.findFirst({
      where: { phone, NOT: { id: user.id } },
      select: { id: true },
    });
    if (conflict) {
      throw new BadRequestException('Phone already in use');
    }

    await this.assertOtpSendRateLimit({ phone, phoneCountryCode });

    const code = this.generateOtpCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const [, otpRecord] = await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: {
          pendingPhone: phone,
          pendingPhoneCountryCode: phoneCountryCode,
        },
      }),
      this.prisma.otpCode.create({
        data: {
          userId: user.id,
          phone,
          phoneCountryCode,
          purpose: OtpPurpose.PHONE_VERIFY,
          code: hashOtpCode(code),
          expiresAt,
        },
      }),
    ]);

    let sendResult;
    try {
      sendResult = await this.whatsAppService.sendOtp({
        toE164,
        code,
      });
    } catch (error) {
      // Do not leave an unusable pending change or count a failed delivery
      // against the user's resend allowance.
      await this.prisma.$transaction([
        this.prisma.otpCode.deleteMany({ where: { id: otpRecord.id } }),
        this.prisma.user.updateMany({
          where: {
            id: user.id,
            pendingPhone: phone,
            pendingPhoneCountryCode: phoneCountryCode,
          },
          data: {
            pendingPhone: null,
            pendingPhoneCountryCode: null,
          },
        }),
      ]);
      throw error;
    }

    const response: {
      success: boolean;
      message: string;
      pendingPhone: string;
      pendingPhoneCountryCode: string;
      devOtp?: string;
    } = {
      success: true,
      message: sendResult.usedDevBypass
        ? 'OTP generated (WhatsApp not ready — use Dev OTP)'
        : 'OTP sent via WhatsApp to the new number',
      pendingPhone: phone,
      pendingPhoneCountryCode: phoneCountryCode,
    };

    if (sendResult.usedDevBypass) {
      response.devOtp = code;
    }

    return response;
  }

  async confirmPhoneChange(actor: AuthenticatedUser, dto: ConfirmPhoneChangeDto) {
    const { user, profile } = await this.getContext(actor);
    const phone = dto.phone.replace(/\D/g, '');
    const phoneCountryCode = this.normalizeCountryCode(
      dto.phoneCountryCode || user.pendingPhoneCountryCode,
    );

    if (
      !user.pendingPhone
      || user.pendingPhone !== phone
      || this.normalizeCountryCode(user.pendingPhoneCountryCode) !== phoneCountryCode
    ) {
      throw new BadRequestException('No pending phone change for this number. Request a new OTP.');
    }

    const otp = await this.consumeHashedOtp({
      userId: user.id,
      phone,
      phoneCountryCode,
      purpose: OtpPurpose.PHONE_VERIFY,
      code: dto.code.trim(),
    });

    const conflict = await this.prisma.user.findFirst({
      where: { phone, NOT: { id: user.id } },
      select: { id: true },
    });
    if (conflict) {
      throw new BadRequestException('Phone already in use');
    }

    const updatedUser = await this.prisma.$transaction(async (tx) => {
      const next = await tx.user.update({
        where: { id: user.id },
        data: {
          phone,
          phoneCountryCode,
          phoneVerified: true,
          pendingPhone: null,
          pendingPhoneCountryCode: null,
          ...(user.emailVerified
            ? { contactVerificationDeadline: null, verificationHeldAt: null }
            : {}),
        },
      });

      if (profile) {
        await tx.profile.update({
          where: { id: profile.id },
          data: {
            candidatePhone: phone,
            candidatePhoneCountryCode: phoneCountryCode,
            candidatePhoneVerified: true,
            ...(user.emailVerified && profile.verificationStatus === 'ON_HOLD'
              ? { verificationStatus: 'DOCUMENT_PENDING' }
              : {}),
          },
        });
      }

      return next;
    });

    return {
      success: true,
      message: 'Phone updated and verified',
      user: this.safeUser(updatedUser),
      profileId: profile?.id || null,
    };
  }

  /** Send a verify-email link to the account's current email (or pending change). */
  async requestEmailVerify(actor: AuthenticatedUser) {
    const { user } = await this.getContext(actor);
    const email = (user.pendingEmail || user.email || '').trim().toLowerCase();

    if (!email) {
      throw new BadRequestException('No email on your account. Add one via Change email first.');
    }
    if (user.emailVerified && !user.pendingEmail) {
      throw new BadRequestException('Email is already verified');
    }

    const sent = await this.authService.issueAndSendEmailVerification(user.id, {
      toEmail: email,
      forPendingChange: Boolean(user.pendingEmail),
    });

    return {
      success: true,
      message: `Verification link sent to ${email}. Open it from your inbox to verify.`,
      email,
      expiresAt: sent.expiresAt,
    };
  }

  /** Send WhatsApp OTP to the account's current phone so it can be marked verified. */
  async requestPhoneVerify(actor: AuthenticatedUser) {
    const { user } = await this.getContext(actor);
    const phone = (user.phone || '').replace(/\D/g, '');
    const phoneCountryCode = this.normalizeCountryCode(user.phoneCountryCode);

    if (!phone) {
      throw new BadRequestException('No phone on your account. Add one via Change phone first.');
    }
    if (user.phoneVerified) {
      throw new BadRequestException('Phone is already verified');
    }

    const toE164 = this.whatsAppService.buildE164(phoneCountryCode, phone);
    await this.assertOtpSendRateLimit({ phone, phoneCountryCode });

    const code = this.generateOtpCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const otpRecord = await this.prisma.otpCode.create({
      data: {
        userId: user.id,
        phone,
        phoneCountryCode,
        purpose: OtpPurpose.PHONE_VERIFY,
        code: hashOtpCode(code),
        expiresAt,
      },
    });

    let sendResult;
    try {
      sendResult = await this.whatsAppService.sendOtp({
        toE164,
        code,
      });
    } catch (error) {
      // A failed Meta request must not consume one of the three resend slots.
      await this.prisma.otpCode.deleteMany({ where: { id: otpRecord.id } });
      throw error;
    }

    const response: {
      success: boolean;
      message: string;
      phone: string;
      phoneCountryCode: string;
      devOtp?: string;
    } = {
      success: true,
      message: sendResult.usedDevBypass
        ? 'OTP generated (WhatsApp not ready — use Dev OTP)'
        : 'OTP sent via WhatsApp to your phone',
      phone,
      phoneCountryCode,
    };

    if (sendResult.usedDevBypass) {
      response.devOtp = code;
    }

    return response;
  }

  async confirmPhoneVerify(actor: AuthenticatedUser, dto: ConfirmContactVerifyDto) {
    const { user, profile } = await this.getContext(actor);
    const phone = (user.phone || '').replace(/\D/g, '');
    const phoneCountryCode = this.normalizeCountryCode(user.phoneCountryCode);

    if (!phone) {
      throw new BadRequestException('No phone on your account');
    }
    if (user.phoneVerified) {
      throw new BadRequestException('Phone is already verified');
    }

    await this.consumeHashedOtp({
      userId: user.id,
      phone,
      phoneCountryCode,
      purpose: OtpPurpose.PHONE_VERIFY,
      code: dto.code.trim(),
    });

    const updatedUser = await this.prisma.$transaction(async (tx) => {
      const next = await tx.user.update({
        where: { id: user.id },
          data: {
            phoneVerified: true,
            ...(user.emailVerified
              ? { contactVerificationDeadline: null, verificationHeldAt: null }
              : {}),
          },
      });

      if (profile) {
        await tx.profile.update({
          where: { id: profile.id },
          data: {
            candidatePhoneVerified: true,
            ...(user.emailVerified && profile.verificationStatus === 'ON_HOLD'
              ? { verificationStatus: 'DOCUMENT_PENDING' }
              : {}),
          },
        });
      }

      return next;
    });

    return {
      success: true,
      message: 'Phone verified',
      user: this.safeUser(updatedUser),
      profileId: profile?.id || null,
    };
  }

  private generateOtpCode(): string {
    return String(randomInt(100000, 1000000));
  }

  private async consumeHashedOtp(args: {
    userId: string;
    purpose: OtpPurpose;
    code: string;
    email?: string;
    phone?: string;
    phoneCountryCode?: string;
  }) {
    const otp = await this.prisma.otpCode.findFirst({
      where: {
        userId: args.userId,
        purpose: args.purpose,
        used: false,
        expiresAt: { gt: new Date() },
        ...(args.email ? { email: args.email } : {}),
        ...(args.phone
          ? { phone: args.phone, phoneCountryCode: args.phoneCountryCode }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!otp) {
      throw new BadRequestException('Invalid or expired OTP');
    }
    if (otp.attemptCount >= OTP_MAX_ATTEMPTS) {
      await this.prisma.otpCode.update({
        where: { id: otp.id },
        data: { used: true },
      });
      throw new BadRequestException('Invalid or expired OTP');
    }
    if (!otpCodesMatch(args.code, otp.code)) {
      const nextAttempts = otp.attemptCount + 1;
      await this.prisma.otpCode.update({
        where: { id: otp.id },
        data: {
          attemptCount: nextAttempts,
          ...(nextAttempts >= OTP_MAX_ATTEMPTS ? { used: true } : {}),
        },
      });
      throw new BadRequestException('Invalid or expired OTP');
    }
    await this.prisma.otpCode.update({
      where: { id: otp.id },
      data: { used: true },
    });
    return otp;
  }

  private normalizeCountryCode(value?: string | null): string {
    const digits = (value || '91').replace(/\D/g, '');
    return digits || '91';
  }

  private async assertOtpSendRateLimit(where: {
    email?: string;
    phone?: string;
    phoneCountryCode?: string;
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

  async updatePreferences(actor: AuthenticatedUser, dto: UpdateSettingsPreferencesDto) {
    const { user } = await this.getContext(actor);
    const presenceVisibility = dto.showOnlineStatus ?? dto.showLastSeen;

    const settings = await this.prisma.userSettings.upsert({
      where: { userId: user.id },
      update: {
        twoFactorEnabled: dto.twoFactorEnabled,
        loginAlertsEnabled: dto.loginAlertsEnabled,
        profileVisible: dto.profileVisible,
        showOnlineStatus: presenceVisibility,
        showLastSeen: presenceVisibility,
        photoVisibility: dto.photoVisibility,
        readReceipts: dto.readReceipts,
        showDistance: dto.showDistance,
        allowDirectFirstMessage: dto.allowDirectFirstMessage,
        showWhoViewedProfile: dto.showWhoViewedProfile,
        notifMatches: dto.notifMatches,
        notifMessages: dto.notifMessages,
        notifProfileViews: dto.notifProfileViews,
        notifInterests: dto.notifInterests,
        notifVerification: dto.notifVerification,
        notifEmailDigest: dto.notifEmailDigest,
        notifSounds: dto.notifSounds,
      },
      create: {
        userId: user.id,
        twoFactorEnabled: dto.twoFactorEnabled ?? false,
        loginAlertsEnabled: dto.loginAlertsEnabled ?? true,
        profileVisible: dto.profileVisible ?? true,
        showOnlineStatus: presenceVisibility ?? true,
        showLastSeen: presenceVisibility ?? true,
        photoVisibility: dto.photoVisibility ?? PhotoVisibility.CANDIDATES,
        readReceipts: dto.readReceipts ?? true,
        showDistance: dto.showDistance ?? true,
        allowDirectFirstMessage: dto.allowDirectFirstMessage ?? true,
        showWhoViewedProfile: dto.showWhoViewedProfile ?? true,
        notifMatches: dto.notifMatches ?? true,
        notifMessages: dto.notifMessages ?? true,
        notifProfileViews: dto.notifProfileViews ?? false,
        notifInterests: dto.notifInterests ?? true,
        notifVerification: dto.notifVerification ?? true,
        notifEmailDigest: dto.notifEmailDigest ?? true,
        notifSounds: dto.notifSounds ?? true,
      },
    });

    return { preferences: this.mapPreferences(settings) };
  }

  async changePassword(actor: AuthenticatedUser, dto: ChangeSettingsPasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: actor.userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.passwordHash) {
      if (!dto.currentPassword) {
        throw new BadRequestException('Enter your current password.');
      }
      const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
      if (!valid) {
        throw new UnauthorizedException('Current password is incorrect');
      }
      if (dto.currentPassword === dto.newPassword) {
        throw new BadRequestException('New password must be different from current password');
      }
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        tokenVersion: { increment: 1 },
      },
    });
    await this.authSessions.revokeAllForUser(user.id);

    return {
      success: true,
      message: user.passwordHash ? 'Password changed successfully' : 'Password set successfully',
      hasPassword: true,
    };
  }

  async setAccountPaused(actor: AuthenticatedUser, dto: { paused: boolean; durationDays?: number | null }) {
    const { user } = await this.getContext(actor);
    const paused = Boolean(dto.paused);
    let accountPausedUntil: Date | null = null;
    if (paused && dto.durationDays) {
      accountPausedUntil = new Date(Date.now() + dto.durationDays * 24 * 60 * 60 * 1000);
    }

    const settings = await this.prisma.userSettings.upsert({
      where: { userId: user.id },
      update: {
        accountPaused: paused,
        accountPausedUntil: paused ? accountPausedUntil : null,
      },
      create: {
        userId: user.id,
        accountPaused: paused,
        accountPausedUntil: paused ? accountPausedUntil : null,
      },
    });

    if (paused) {
      await this.prisma.accountClosureEvent.create({
        data: {
          userId: user.id,
          action: 'PAUSE',
          pauseDays: dto.durationDays ?? null,
        },
      });
    }

    return {
      accountPaused: settings.accountPaused,
      accountPausedUntil: settings.accountPausedUntil,
    };
  }

  async deleteAccount(actor: AuthenticatedUser, dto: DeleteAccountDto = {}) {
    const user = await this.prisma.user.findUnique({ where: { id: actor.userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (user.role === Role.ADMIN || user.role === Role.STAFF || user.role === Role.COMMUNITY_MANAGER) {
      throw new ForbiddenException('This account type cannot be deleted from the app');
    }

    if (user.passwordHash) {
      const password = String(dto.currentPassword || '');
      if (!password) {
        throw new UnauthorizedException('Enter your current password to delete this account');
      }
      const ok = await bcrypt.compare(password, user.passwordHash);
      if (!ok) {
        throw new UnauthorizedException('Current password is incorrect');
      }
    } else {
      const confirm = String(dto.confirmText || '').trim().toUpperCase();
      if (confirm !== 'DELETE') {
        throw new BadRequestException('Type DELETE to confirm account deletion');
      }
    }

    const suffix = `${Date.now()}_${user.id.slice(0, 6)}`;

    const profiles = await this.prisma.profile.findMany({
      where: {
        OR: [{ createdByUserId: user.id }, { candidateUserId: user.id }],
      },
      include: {
        photos: { select: { id: true, storageKey: true, cardStorageKey: true, thumbStorageKey: true } },
      },
    });

    // Best-effort S3 cleanup before DB scrub (failures must not block erasure).
    for (const profile of profiles) {
      for (const photo of profile.photos) {
        for (const key of [photo.storageKey, photo.cardStorageKey, photo.thumbStorageKey]) {
          if (!key) continue;
          try {
            await this.uploadService.deleteObject(key);
          } catch {
            /* continue */
          }
        }
      }
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.accountClosureEvent.create({
        data: {
          userId: user.id,
          action: 'DELETE',
          reasonCode: dto.reasonCode || null,
          reasonDetail: dto.reasonDetail?.trim() || null,
          marriedViaApp: typeof dto.marriedViaApp === 'boolean' ? dto.marriedViaApp : null,
          partnerName: dto.partnerName?.trim() || null,
          storyText: dto.storyText?.trim() || null,
          botherReasons: Array.isArray(dto.botherReasons) ? dto.botherReasons : undefined,
          feedbackText: dto.feedbackText?.trim() || null,
        },
      });

      await tx.userSettings.upsert({
        where: { userId: user.id },
        update: {
          accountPaused: true,
          accountPausedUntil: null,
          profileVisible: false,
        },
        create: {
          userId: user.id,
          accountPaused: true,
          accountPausedUntil: null,
          profileVisible: false,
        },
      });

      await tx.pushSubscription.deleteMany({ where: { userId: user.id } });
      await tx.nativePushToken.deleteMany({ where: { userId: user.id } });

      for (const profile of profiles) {
        await tx.profilePhoto.deleteMany({ where: { profileId: profile.id } });
        await tx.profile.update({
          where: { id: profile.id },
          data: {
            candidateEmail: null,
            candidatePhone: null,
            candidatePhoneCountryCode: null,
            about: null,
            fatherMobile: null,
            motherMobile: null,
            paternalGrandMobile: null,
            paternalGrandmotherMobile: null,
            maternalGrandMobile: null,
            maternalGrandmotherMobile: null,
            candidateFullName: 'Deleted user',
            candidateFirstName: 'Deleted',
            candidateLastName: 'user',
            verificationStatus: 'REJECTED',
          },
        });
        await tx.profileSibling.updateMany({
          where: { profileId: profile.id },
          data: { mobile: null, name: 'Removed' },
        });
        await tx.profileRelative.updateMany({
          where: { profileId: profile.id },
          data: { mobile: null, name: 'Removed' },
        });
        await tx.profileAddress.updateMany({
          where: { profileId: profile.id },
          data: { line1: null, pincode: null },
        });
      }

      await tx.consentRecord.updateMany({
        where: { userId: user.id, withdrawnAt: null },
        data: { withdrawnAt: new Date() },
      });

      await tx.user.update({
        where: { id: user.id },
        data: {
          isActive: false,
          isBanned: true,
          tokenVersion: { increment: 1 },
          firstName: 'Deleted',
          lastName: 'User',
          fullName: 'Deleted User',
          dateOfBirth: null,
          gender: null,
          email: user.email ? `deleted_${suffix}@waniconnect.local` : user.email,
          phone: user.phone ? `deleted_${suffix}` : user.phone,
          passwordHash: null,
          pendingEmail: null,
          pendingPhone: null,
          pendingPhoneCountryCode: null,
          emailVerificationTokenHash: null,
        },
      });
    });

    return { success: true, message: 'Account deleted successfully' };
  }

  private async getContext(actor: AuthenticatedUser) {
    const user = await this.prisma.user.findUnique({
      where: { id: actor.userId },
      include: { settings: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    let profile: {
      id: string;
      candidateFullName: string;
      candidateEmail: string | null;
      candidatePhone: string | null;
      candidatePhoneCountryCode: string | null;
      about: string | null;
      verificationStatus: 'DOCUMENT_PENDING' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'ON_HOLD';
    } | null = null;

    if (user.role === Role.CANDIDATE) {
      profile = await this.prisma.profile.findFirst({
        where: { candidateUserId: user.id },
        select: {
          id: true,
          candidateFullName: true,
          candidateEmail: true,
          candidatePhone: true,
          candidatePhoneCountryCode: true,
          about: true,
          verificationStatus: true,
        },
      });
    } else if (user.role === Role.CREATOR) {
      profile = await this.prisma.profile.findFirst({
        where: { createdByUserId: user.id },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          candidateFullName: true,
          candidateEmail: true,
          candidatePhone: true,
          candidatePhoneCountryCode: true,
          about: true,
          verificationStatus: true,
        },
      });
    }

    return { user, profile, settings: user.settings };
  }

  private async expirePausedIfNeeded(userId: string, settings: any) {
    if (
      !settings?.accountPaused
      || !settings.accountPausedUntil
      || new Date(settings.accountPausedUntil).getTime() > Date.now()
    ) {
      return settings;
    }

    return this.prisma.userSettings.update({
      where: { userId },
      data: {
        accountPaused: false,
        accountPausedUntil: null,
      },
    });
  }

  private mapPreferences(settings: any) {
    return {
      twoFactorEnabled: settings?.twoFactorEnabled ?? false,
      loginAlertsEnabled: settings?.loginAlertsEnabled ?? true,
      profileVisible: settings?.profileVisible ?? true,
      showOnlineStatus: settings?.showOnlineStatus ?? true,
      showLastSeen: settings?.showOnlineStatus ?? settings?.showLastSeen ?? true,
      photoVisibility: normalizePhotoVisibility(settings?.photoVisibility),
      readReceipts: settings?.readReceipts ?? true,
      showDistance: settings?.showDistance ?? true,
      allowDirectFirstMessage: settings?.allowDirectFirstMessage ?? true,
      showWhoViewedProfile: settings?.showWhoViewedProfile ?? true,
      notifMatches: settings?.notifMatches ?? true,
      notifMessages: settings?.notifMessages ?? true,
      notifProfileViews: settings?.notifProfileViews ?? false,
      notifInterests: settings?.notifInterests ?? true,
      notifVerification: settings?.notifVerification ?? true,
      notifEmailDigest: settings?.notifEmailDigest ?? true,
      notifSounds: settings?.notifSounds ?? true,
      accountPaused: settings?.accountPaused ?? false,
      accountPausedUntil: settings?.accountPausedUntil
        ? new Date(settings.accountPausedUntil).toISOString()
        : null,
    };
  }

  private safeUser(user: {
    id: string;
    role: Role;
    fullName: string | null;
    gender: string | null;
    dateOfBirth: Date | null;
    email: string | null;
    phone: string | null;
    phoneCountryCode?: string | null;
    phoneVerified: boolean;
    emailVerified?: boolean;
    pendingEmail?: string | null;
    pendingPhone?: string | null;
    pendingPhoneCountryCode?: string | null;
    isActive: boolean;
    isBanned: boolean;
    createdAt: Date;
    updatedAt: Date;
    passwordHash: string | null;
  }) {
    const { passwordHash, ...safe } = user;
    return {
      ...safe,
      hasPassword: Boolean(passwordHash),
    };
  }
}
