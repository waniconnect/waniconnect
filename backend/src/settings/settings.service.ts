import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InteractionType, PhotoVisibility, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { PrismaService } from '../prisma/prisma.service';
import { ChangeSettingsPasswordDto } from './dto/change-settings-password.dto';
import { UpdateSettingsAccountDto } from './dto/update-settings-account.dto';
import { UpdateSettingsPreferencesDto } from './dto/update-settings-preferences.dto';

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettingsOverview(actor: AuthenticatedUser) {
    const { user, profile, settings } = await this.getContext(actor);
    const [blockedUsersCount, reportedUsersCount, hiddenUsersCount] = await Promise.all([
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
    ]);

    return {
      account: {
        fullName: user.fullName || profile?.candidateFullName || '',
        email: user.email || profile?.candidateEmail || '',
        phone: user.phone || profile?.candidatePhone || '',
        about: profile?.about || '',
        memberSince: user.createdAt,
        plan: 'Free',
      },
      preferences: this.mapPreferences(settings),
      metadata: {
        role: user.role,
        profileId: profile?.id || null,
        blockedUsersCount,
        reportedUsersCount,
        hiddenUsersCount,
      },
    };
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

    if (cleanEmail && cleanEmail !== user.email) {
      const conflict = await this.prisma.user.findFirst({
        where: { email: cleanEmail, NOT: { id: user.id } },
        select: { id: true },
      });
      if (conflict) {
        throw new BadRequestException('Email already in use');
      }
    }

    if (cleanPhone && cleanPhone !== user.phone) {
      const conflict = await this.prisma.user.findFirst({
        where: { phone: cleanPhone, NOT: { id: user.id } },
        select: { id: true },
      });
      if (conflict) {
        throw new BadRequestException('Phone already in use');
      }
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        fullName: dto.fullName?.trim() || undefined,
        email: cleanEmail || undefined,
        phone: cleanPhone || undefined,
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
        notifMatches: dto.notifMatches,
        notifMessages: dto.notifMessages,
        notifProfileViews: dto.notifProfileViews,
        notifInterests: dto.notifInterests,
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
        photoVisibility: dto.photoVisibility ?? PhotoVisibility.MATCHES,
        readReceipts: dto.readReceipts ?? true,
        showDistance: dto.showDistance ?? true,
        notifMatches: dto.notifMatches ?? true,
        notifMessages: dto.notifMessages ?? true,
        notifProfileViews: dto.notifProfileViews ?? false,
        notifInterests: dto.notifInterests ?? true,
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

    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('New password must be different from current password');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    return { success: true, message: 'Password changed successfully' };
  }

  async setAccountPaused(actor: AuthenticatedUser, paused: boolean) {
    const { user } = await this.getContext(actor);

    const settings = await this.prisma.userSettings.upsert({
      where: { userId: user.id },
      update: { accountPaused: paused },
      create: {
        userId: user.id,
        accountPaused: paused,
      },
    });

    return { accountPaused: settings.accountPaused };
  }

  async deleteAccount(actor: AuthenticatedUser) {
    const user = await this.prisma.user.findUnique({ where: { id: actor.userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const suffix = `${Date.now()}_${user.id.slice(0, 6)}`;

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        isActive: false,
        isBanned: true,
        email: user.email ? `deleted_${suffix}@waniconnect.local` : user.email,
        phone: user.phone ? `deleted_${suffix}` : user.phone,
      },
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

    let profile: { id: string; candidateFullName: string; candidateEmail: string | null; candidatePhone: string | null; about: string | null } | null = null;

    if (user.role === Role.CANDIDATE) {
      profile = await this.prisma.profile.findFirst({
        where: { candidateUserId: user.id },
        select: {
          id: true,
          candidateFullName: true,
          candidateEmail: true,
          candidatePhone: true,
          about: true,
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
          about: true,
        },
      });
    }

    return { user, profile, settings: user.settings };
  }

  private mapPreferences(settings: {
    twoFactorEnabled: boolean;
    loginAlertsEnabled: boolean;
    profileVisible: boolean;
    showOnlineStatus: boolean;
    showLastSeen: boolean;
    photoVisibility: PhotoVisibility;
    readReceipts: boolean;
    showDistance: boolean;
    notifMatches: boolean;
    notifMessages: boolean;
    notifProfileViews: boolean;
    notifInterests: boolean;
    notifEmailDigest: boolean;
    notifSounds: boolean;
    accountPaused: boolean;
  } | null) {
    return {
      twoFactorEnabled: settings?.twoFactorEnabled ?? false,
      loginAlertsEnabled: settings?.loginAlertsEnabled ?? true,
      profileVisible: settings?.profileVisible ?? true,
      showOnlineStatus: settings?.showOnlineStatus ?? true,
      showLastSeen: settings?.showOnlineStatus ?? settings?.showLastSeen ?? true,
      photoVisibility: settings?.photoVisibility ?? PhotoVisibility.MATCHES,
      readReceipts: settings?.readReceipts ?? true,
      showDistance: settings?.showDistance ?? true,
      notifMatches: settings?.notifMatches ?? true,
      notifMessages: settings?.notifMessages ?? true,
      notifProfileViews: settings?.notifProfileViews ?? false,
      notifInterests: settings?.notifInterests ?? true,
      notifEmailDigest: settings?.notifEmailDigest ?? true,
      notifSounds: settings?.notifSounds ?? true,
      accountPaused: settings?.accountPaused ?? false,
    };
  }

  private safeUser(user: {
    id: string;
    role: Role;
    title: string | null;
    titleOther: string | null;
    fullName: string | null;
    gender: string | null;
    dateOfBirth: Date | null;
    email: string | null;
    phone: string | null;
    phoneVerified: boolean;
    isActive: boolean;
    isBanned: boolean;
    createdAt: Date;
    updatedAt: Date;
    passwordHash: string;
  }) {
    const { passwordHash, ...safe } = user;
    return safe;
  }
}
