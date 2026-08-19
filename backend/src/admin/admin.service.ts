import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import * as bcrypt from 'bcryptjs';
import { InviteStatus, Prisma, Role, ReferralAttributionEventType } from '../prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  BulkDecideVerificationDocumentsDto,
  DecideVerificationDocumentDto,
} from '../verification/dto/verification-document.dto';
import { VerificationService } from '../verification/verification.service';
import { InviteService } from '../invite/invite.service';
import { ChatCryptoService } from '../chat/chat-crypto.service';
import { ReferralAttributionService } from '../referral/referral-attribution.service';
import { STAFF_BULK_SIGNUP_ACTION } from '../staff/staff-bulk-audit.util';

function csvEscape(value: unknown): string {
  if (value == null) return '';
  const text = String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function toCsv(headers: string[], rows: Array<Array<unknown>>): string {
  const lines = [
    headers.map(csvEscape).join(','),
    ...rows.map((row) => row.map(csvEscape).join(',')),
  ];
  return `${lines.join('\n')}\n`;
}

function generateTemporaryPassword(): string {
  return randomBytes(12).toString('base64url').replace(/[^a-zA-Z0-9]/g, 'A').slice(0, 14);
}

function batchCounts(meta: unknown, after: unknown) {
  const source = (meta && typeof meta === 'object' ? meta : null)
    || (after && typeof after === 'object' ? after : null)
    || {};
  const record = source as { total?: unknown; created?: unknown; failed?: unknown };
  return {
    total: Number(record.total) || 0,
    created: Number(record.created) || 0,
    failed: Number(record.failed) || 0,
  };
}

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly verificationService: VerificationService,
    private readonly inviteService: InviteService,
    private readonly chatCryptoService: ChatCryptoService,
    private readonly referralAttribution: ReferralAttributionService,
  ) {}

  listPendingProfileVerifications(params?: {
    status?: string;
    sort?: 'oldest' | 'newest';
    search?: string;
  }) {
    return this.verificationService.listPendingForAdmin(params);
  }

  getVerificationDocumentViewUrl(documentId: string, actorUserId: string) {
    return this.verificationService.getAdminViewUrl(documentId, actorUserId);
  }

  decideProfileVerification(
    documentId: string,
    actorUserId: string,
    dto: DecideVerificationDocumentDto,
  ) {
    return this.verificationService.decide(documentId, actorUserId, dto);
  }

  bulkDecideProfileVerifications(
    actorUserId: string,
    dto: BulkDecideVerificationDocumentsDto,
  ) {
    return this.verificationService.bulkDecide(actorUserId, dto);
  }

  private async assertMessageExists(messageId: string) {
    const message = await this.prisma.chatMessage.findUnique({
      where: { id: messageId },
      select: {
        id: true,
        conversationId: true,
        moderationState: true,
        flaggedReason: true,
      },
    });

    if (!message) throw new NotFoundException('Message not found');
    return message;
  }

  /** Decrypt on read for admin moderation — do not rely on stored previewText bodies. */
  private moderationPreviewForAdmin(message: {
    deletedAt?: Date | null;
    ciphertext?: string | null;
    iv?: string | null;
    authTag?: string | null;
    previewText?: string | null;
    messageType?: string | null;
  }): string {
    if (message.deletedAt) {
      return 'This message was deleted';
    }
    if (message.ciphertext && message.iv && message.authTag) {
      try {
        const plain = this.chatCryptoService.decrypt(
          {
            ciphertext: message.ciphertext,
            iv: message.iv,
            authTag: message.authTag,
            keyVersion: (message as { keyVersion?: string | null }).keyVersion,
          },
          (message as { conversationId?: string }).conversationId
            ? `chat:${(message as { conversationId?: string }).conversationId}`
            : undefined,
        );
        if (plain && plain !== '[attachment]') {
          return plain;
        }
      } catch {
        // fall through to type label
      }
    }
    if (message.messageType === 'IMAGE') return 'Photo';
    if (message.messageType === 'DOCUMENT') return 'Document';
    const stored = (message.previewText || '').trim();
    if (
      stored === 'Message'
      || stored === 'Photo'
      || stored === 'Document'
      || stored === 'This message was deleted'
      || stored.endsWith(' photos')
      || stored.endsWith(' attachments')
    ) {
      return stored;
    }
    return 'Message';
  }

  private buildUserWhere(params?: {
    search?: string;
    role?: string;
    status?: string;
    verified?: string;
    verificationStatus?: string;
    lastSeen?: string;
    gender?: string;
    joinedIn?: string;
  }): Prisma.UserWhereInput {
    const where: Prisma.UserWhereInput = {};
    const andClauses: Prisma.UserWhereInput[] = [];

    const search = params?.search?.trim();
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { id: { contains: search } },
        { candidateProfile: { candidateFullName: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const role = params?.role?.trim().toUpperCase();
    if (role && role !== 'ALL') {
      where.role = role as any;
    }

    const status = (params?.status || 'ALL').toUpperCase();
    if (status === 'ACTIVE') {
      where.isActive = true;
      where.isBanned = false;
    } else if (status === 'BANNED') {
      where.isBanned = true;
    } else if (status === 'FLAGGED') {
      where.isActive = false;
      where.isBanned = false;
    }

    const verified = (params?.verified || 'ALL').toUpperCase();
    if (verified === 'YES') {
      where.emailVerified = true;
      where.phoneVerified = true;
    } else if (verified === 'NO') {
      andClauses.push({ OR: [{ emailVerified: false }, { phoneVerified: false }] });
    }

    const vs = (params?.verificationStatus || '').toUpperCase();
    if (vs && vs !== 'ALL') {
      if (vs === 'NONE') {
        andClauses.push({ candidateProfile: { is: null } });
      } else {
        andClauses.push({ candidateProfile: { verificationStatus: vs as any } });
      }
    }

    // lastSeen filter: active in past N days
    const lastSeenDays = Number(params?.lastSeen || 0);
    if (lastSeenDays > 0) {
      const since = new Date(Date.now() - lastSeenDays * 24 * 60 * 60 * 1000);
      andClauses.push({ lastSeenAt: { gte: since } });
    } else if (params?.lastSeen === 'inactive30') {
      const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      andClauses.push({
        OR: [{ lastSeenAt: { lt: cutoff } }, { lastSeenAt: null }],
      });
    }

    // gender filter — matches candidateGender on the profile OR gender on the user itself
    const gender = (params?.gender || '').trim().toLowerCase();
    if (gender && gender !== 'all') {
      andClauses.push({
        OR: [
          { gender: { equals: gender, mode: 'insensitive' } },
          { candidateProfile: { candidateGender: { equals: gender, mode: 'insensitive' } } },
        ],
      });
    }

    // joinedIn: today | week | month | quarter
    const joinedIn = (params?.joinedIn || '').toLowerCase();
    if (joinedIn && joinedIn !== 'all') {
      const dayMap: Record<string, number> = { today: 1, week: 7, month: 30, quarter: 90 };
      const days = dayMap[joinedIn];
      if (days) {
        const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
        andClauses.push({ createdAt: { gte: since } });
      }
    }

    if (andClauses.length) {
      where.AND = andClauses;
    }

    return where;
  }

  async listUsers(params?: {
    search?: string;
    role?: string;
    status?: string;
    verified?: string;
    verificationStatus?: string;
    lastSeen?: string;
    gender?: string;
    joinedIn?: string;
    orderBy?: string;
    page?: number;
    pageSize?: number;
  }) {
    const pageSize = Math.min(Math.max(Number(params?.pageSize) || 25, 1), 100);
    const page = Math.max(Number(params?.page) || 1, 1);
    const where = this.buildUserWhere(params);

    const orderByMap: Record<string, Prisma.UserOrderByWithRelationInput> = {
      newest: { createdAt: 'desc' },
      oldest: { createdAt: 'asc' },
      lastSeen: { lastSeenAt: { sort: 'desc', nulls: 'last' } },
      name: { fullName: 'asc' },
    };
    const orderBy = orderByMap[params?.orderBy || ''] ?? { createdAt: 'desc' };

    const total = await this.prisma.user.count({ where });
    const pageCount = Math.max(1, Math.ceil(total / pageSize) || 1);
    const safePage = Math.min(page, pageCount);

    const items = await this.prisma.user.findMany({
      where,
      select: {
        id: true,
        role: true,
        fullName: true,
        email: true,
        phone: true,
        isActive: true,
        isBanned: true,
        emailVerified: true,
        phoneVerified: true,
        gender: true,
        createdAt: true,
        lastSeenAt: true,
        referredByManager: { select: { id: true, groupName: true } },
        candidateProfile: {
          select: {
            id: true,
            verificationStatus: true,
            username: true,
            candidateGender: true,
            photos: { take: 1, select: { thumbUrl: true, url: true }, orderBy: { sortOrder: 'asc' } },
          },
        },
      },
      orderBy,
      skip: (safePage - 1) * pageSize,
      take: pageSize,
    });

    return { items, total, page: safePage, pageSize, pageCount };
  }

  async getUserStats() {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [total, active, banned, flagged, staff, newToday, newWeek, newMonth, male, female] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.user.count({ where: { isActive: true, isBanned: false } }),
        this.prisma.user.count({ where: { isBanned: true } }),
        this.prisma.user.count({ where: { isActive: false, isBanned: false } }),
        this.prisma.user.count({ where: { role: 'STAFF' } }),
        this.prisma.user.count({ where: { createdAt: { gte: startOfToday } } }),
        this.prisma.user.count({ where: { createdAt: { gte: startOfWeek } } }),
        this.prisma.user.count({ where: { createdAt: { gte: startOfMonth } } }),
        this.prisma.user.count({ where: { gender: { equals: 'male', mode: 'insensitive' } } }),
        this.prisma.user.count({ where: { gender: { equals: 'female', mode: 'insensitive' } } }),
      ]);
    return { total, active, banned, flagged, staff, newToday, newWeek, newMonth, male, female };
  }

  async getUserDetail(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        role: true,
        fullName: true,
        email: true,
        phone: true,
        phoneCountryCode: true,
        gender: true,
        dateOfBirth: true,
        emailVerified: true,
        phoneVerified: true,
        contactVerificationDeadline: true,
        verificationHeldAt: true,
        isActive: true,
        isBanned: true,
        crmStatus: true,
        lastSeenAt: true,
        adminNotes: true,
        createdAt: true,
        updatedAt: true,
        referredByManager: {
          select: { id: true, groupName: true, slug: true },
        },
        candidateProfile: {
          select: {
            id: true,
            candidateFullName: true,
            candidateEmail: true,
            candidatePhone: true,
            profileFor: true,
            verificationStatus: true,
            verificationSubmittedAt: true,
            verificationReviewedAt: true,
            verificationDecisionReason: true,
            currentCity: true,
            community: true,
            maritalStatus: true,
            username: true,
            usernameSearchable: true,
            photos: { take: 1, select: { url: true }, orderBy: { sortOrder: 'asc' } },
          },
        },
        createdProfiles: {
          select: {
            id: true,
            candidateFullName: true,
            profileFor: true,
            verificationStatus: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        _count: {
          select: {
            profileReports: true,
            chatAbuseSignals: true,
          },
        },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const [recentReports, recentAudit, recentSessions, attributionLineage] = await Promise.all([
      this.prisma.profileReport.findMany({
        where: {
          OR: [
            { reporterUserId: id },
            { targetProfile: { candidateUserId: id } },
            { targetProfile: { createdByUserId: id } },
          ],
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          reason: true,
          isResolved: true,
          createdAt: true,
          targetProfile: { select: { id: true, candidateFullName: true } },
        },
      }),
      this.prisma.adminAuditLog.findMany({
        where: {
          entityType: 'USER',
          entityId: id,
        },
        orderBy: { createdAt: 'desc' },
        take: 8,
        select: {
          id: true,
          action: true,
          entityType: true,
          createdAt: true,
          metadataJson: true,
          actorUser: { select: { fullName: true, email: true } },
        },
      }),
      this.prisma.authSession.findMany({
        where: { userId: id },
        orderBy: { lastSeenAt: 'desc' },
        take: 15,
        select: {
          id: true,
          userAgent: true,
          ipAddress: true,
          label: true,
          createdAt: true,
          lastSeenAt: true,
          expiresAt: true,
          revokedAt: true,
        },
      }),
      this.referralAttribution.getLineageForUser(id),
    ]);

    return { ...user, recentReports, recentAudit, recentSessions, attributionLineage };
  }

  async patchUserAdminNotes(id: string, notes: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: { id: true } });
    if (!user) throw new NotFoundException('User not found');
    return this.prisma.user.update({
      where: { id },
      data: { adminNotes: notes || null },
      select: { id: true, adminNotes: true },
    });
  }

  async suspendUser(id: string, daysFromNow: number) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
    if (!user) throw new NotFoundException('User not found');
    const deadline = daysFromNow > 0
      ? new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000)
      : null;
    return this.prisma.user.update({
      where: { id },
      data: {
        contactVerificationDeadline: deadline,
        verificationHeldAt: deadline ? new Date() : null,
      },
      select: { id: true, contactVerificationDeadline: true, verificationHeldAt: true },
    });
  }

  async patchUserCrmStatus(id: string, status: string, actorUserId?: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, crmStatus: true, referredByManagerId: true },
    });
    if (!user) throw new NotFoundException('User not found');
    const valid = ['NEW', 'CONTACTED', 'PROFILE_IN_PROGRESS', 'READY_TO_MATCH', 'ON_HOLD', 'CLOSED'];
    if (!valid.includes(status)) throw new NotFoundException('Invalid CRM status');

    const updated = await this.prisma.user.update({
      where: { id },
      data: { crmStatus: status as any },
      select: { id: true, crmStatus: true, referredByManagerId: true },
    });

    if (actorUserId && user.referredByManagerId) {
      try {
        await this.prisma.adminAuditLog.create({
          data: {
            actorUserId,
            entityType: 'USER',
            entityId: id,
            action: 'CRM_STATUS_OVERRIDE',
            beforeJson: { crmStatus: user.crmStatus },
            afterJson: { crmStatus: status, referredByManagerId: user.referredByManagerId },
            metadataJson: { scope: 'community_referral' },
          },
        });
        await this.prisma.communityCrmAuditLog.create({
          data: {
            communityManagerId: user.referredByManagerId,
            actorUserId,
            action: 'UPDATE_CRM_STATUS',
            entityType: 'USER',
            entityId: id,
            meta: { crmStatus: status, adminOverride: true },
          },
        });
      } catch {
        // never block admin override on audit failure
      }
    }

    return updated;
  }

  async exportUsersCsv(params?: {
    search?: string;
    role?: string;
    status?: string;
    verified?: string;
  }) {
    const where = this.buildUserWhere(params);
    const users = await this.prisma.user.findMany({
      where,
      select: {
        id: true,
        role: true,
        fullName: true,
        email: true,
        phone: true,
        isActive: true,
        isBanned: true,
        emailVerified: true,
        phoneVerified: true,
        createdAt: true,
        referredByManager: { select: { groupName: true } },
        candidateProfile: { select: { verificationStatus: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 5000,
    });

    return toCsv(
      [
        'id',
        'fullName',
        'email',
        'phone',
        'role',
        'isActive',
        'isBanned',
        'emailVerified',
        'phoneVerified',
        'verificationStatus',
        'broughtBy',
        'createdAt',
      ],
      users.map((u) => [
        u.id,
        u.fullName,
        u.email,
        u.phone,
        u.role,
        u.isActive,
        u.isBanned,
        u.emailVerified,
        u.phoneVerified,
        u.candidateProfile?.verificationStatus || '',
        u.referredByManager?.groupName || '',
        u.createdAt?.toISOString?.() || u.createdAt,
      ]),
    );
  }

  async exportReferralsCsv(params?: { search?: string }) {
    const search = params?.search?.trim();
    const where: Prisma.UserWhereInput = {
      referredByManagerId: { not: null },
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' as const } },
              { email: { contains: search, mode: 'insensitive' as const } },
              { phone: { contains: search } },
            ],
          }
        : {}),
    };
    const users = await this.prisma.user.findMany({
      where,
      include: {
        referredByManager: { select: { groupName: true, slug: true } },
        candidateProfile: { select: { currentCity: true, verificationStatus: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 5000,
    });
    return toCsv(
      ['userId', 'fullName', 'email', 'phone', 'crmStatus', 'broughtBy', 'city', 'verificationStatus', 'createdAt'],
      users.map((u) => [
        u.id,
        u.fullName,
        u.email,
        u.phone,
        u.crmStatus,
        u.referredByManager?.groupName || '',
        u.candidateProfile?.currentCity || '',
        u.candidateProfile?.verificationStatus || '',
        u.createdAt?.toISOString?.() || u.createdAt,
      ]),
    );
  }

  async exportVerificationsCsv(params?: { status?: string }) {
    const items = await this.verificationService.listPendingForAdmin({
      status: params?.status || 'ALL',
      sort: 'oldest',
    });
    return toCsv(
      [
        'documentId',
        'profileId',
        'candidateName',
        'email',
        'phone',
        'documentStatus',
        'profileStatus',
        'fileName',
        'submittedAt',
        'reviewedAt',
        'reason',
      ],
      items.map((item: any) => [
        item.id,
        item.profileId,
        item.profile?.candidateFullName,
        item.profile?.candidateEmail,
        item.profile?.candidatePhone,
        item.status,
        item.profile?.verificationStatus,
        item.originalFileName,
        item.submittedAt,
        item.reviewedAt,
        item.decisionReason || item.profile?.verificationDecisionReason,
      ]),
    );
  }

  async exportAuditLogsCsv(params?: {
    search?: string;
    action?: string;
    entityType?: string;
  }) {
    const result = await this.getAuditLogs({
      ...params,
      page: 1,
      pageSize: 2000,
    });
    return toCsv(
      ['id', 'action', 'entityType', 'entityId', 'actorName', 'actorEmail', 'createdAt', 'reason'],
      result.items.map((log: any) => [
        log.id,
        log.action,
        log.entityType,
        log.entityId,
        log.actorUser?.fullName,
        log.actorUser?.email,
        log.createdAt,
        log.metadataJson?.reason || '',
      ]),
    );
  }

  async deleteUser(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        createdProfiles: {
          select: { id: true },
        },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const profileIds = user.createdProfiles.map((profile) => profile.id);
    await this.verificationService.deleteDocumentsForProfiles(profileIds);

    await this.prisma.$transaction(async (tx) => {
      // Profiles where this user was the claimed candidate (creator-owned profiles).
      const candidateProfiles = await tx.profile.findMany({
        where: { candidateUserId: id },
        select: { id: true },
      });
      const candidateProfileIds = candidateProfiles.map((p) => p.id);

      // Remove invites linked to this user (as sender) or to profiles being deleted.
      const invites = await tx.profileInvite.findMany({
        where: {
          OR: [
            { senderId: id },
            profileIds.length ? { profileId: { in: profileIds } } : undefined,
          ].filter(Boolean) as Array<Record<string, unknown>>,
        },
        select: { id: true },
      });

      const inviteIds = invites.map((invite) => invite.id);
      if (inviteIds.length) {
        await tx.inviteOtp.deleteMany({
          where: {
            inviteId: { in: inviteIds },
          },
        });

        await tx.profileInvite.deleteMany({
          where: {
            id: { in: inviteIds },
          },
        });
      }

      // Candidate deleted, but creator's shared profile remains: un-claim and
      // reopen invite so Home shows "send invite" again.
      if (candidateProfileIds.length) {
        await tx.profile.updateMany({
          where: { id: { in: candidateProfileIds } },
          data: {
            candidateUserId: null,
            isClaimed: false,
            candidateEmailVerified: false,
            candidatePhoneVerified: false,
          },
        });

        const reopenInvites = await tx.profileInvite.findMany({
          where: {
            profileId: { in: candidateProfileIds },
            direction: 'TO_CANDIDATE',
          },
          select: { id: true },
        });
        const reopenInviteIds = reopenInvites.map((i) => i.id);
        if (reopenInviteIds.length) {
          await tx.inviteOtp.deleteMany({
            where: { inviteId: { in: reopenInviteIds } },
          });
          await tx.profileInvite.updateMany({
            where: { id: { in: reopenInviteIds } },
            data: {
              status: InviteStatus.PENDING,
              acceptedAt: null,
              otpVerifiedAt: null,
              emailOtpVerifiedAt: null,
              phoneOtpVerifiedAt: null,
              emailVerificationTokenHash: null,
              emailVerificationExpiresAt: null,
              emailVerificationSentAt: null,
              expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            },
          });
        }
      }

      if (profileIds.length) {
        await tx.profile.deleteMany({
          where: {
            id: { in: profileIds },
          },
        });
      }

      // OTP relation does not define onDelete behavior in schema.
      await tx.otpCode.deleteMany({
        where: { userId: id },
      });

      await tx.user.delete({ where: { id } });
    });

    return { message: 'User deleted successfully' };
  }

  async banUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return this.prisma.user.update({
      where: { id },
      data: { isBanned: true, isActive: false, tokenVersion: { increment: 1 } },
      select: { id: true, isBanned: true, isActive: true, tokenVersion: true },
    });
  }

  async unbanUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return this.prisma.user.update({
      where: { id },
      data: { isBanned: false, isActive: true, tokenVersion: { increment: 1 } },
      select: { id: true, isBanned: true, isActive: true, tokenVersion: true },
    });
  }

  async flagUser(id: string) {
    // Flag is a soft marker — kept in isActive for now
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return this.prisma.user.update({
      where: { id },
      data: { isActive: false, tokenVersion: { increment: 1 } },
      select: { id: true, isActive: true, tokenVersion: true },
    });
  }

  async unflagUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return this.prisma.user.update({
      where: { id },
      data: { isActive: true },
      select: { id: true, isBanned: true, isActive: true },
    });
  }

  async softDeleteProfile(id: string) {
    const profile = await this.prisma.profile.findUnique({ where: { id } });
    if (!profile) throw new NotFoundException('Profile not found');
    await this.verificationService.deleteDocumentsForProfiles([id]);
    await this.prisma.profile.delete({ where: { id } });
    return { message: 'Profile deleted successfully' };
  }

  async getAuditLogs(params?: {
    search?: string;
    action?: string;
    entityType?: string;
    page?: number;
    pageSize?: number;
  }) {
    const pageSize = Math.min(Math.max(Number(params?.pageSize) || 25, 1), 100);
    const page = Math.max(Number(params?.page) || 1, 1);
    const search = params?.search?.trim();
    const action = params?.action?.trim();
    const entityType = params?.entityType?.trim().toUpperCase();

    const where: Prisma.AdminAuditLogWhereInput = {};
    if (action) where.action = { contains: action, mode: 'insensitive' };
    if (
      entityType
      && ['CHAT_MESSAGE', 'CHAT_CONVERSATION', 'USER', 'PROFILE_REPORT', 'PROFILE_VERIFICATION'].includes(entityType)
    ) {
      where.entityType = entityType as any;
    }
    if (search) {
      where.OR = [
        { action: { contains: search, mode: 'insensitive' } },
        { entityId: { contains: search } },
        { actorUser: { fullName: { contains: search, mode: 'insensitive' } } },
        { actorUser: { email: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const total = await this.prisma.adminAuditLog.count({ where });
    const pageCount = Math.max(1, Math.ceil(total / pageSize) || 1);
    const safePage = Math.min(page, pageCount);

    const items = await this.prisma.adminAuditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (safePage - 1) * pageSize,
      take: pageSize,
      include: {
        actorUser: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
      },
    });

    return { items, total, page: safePage, pageSize, pageCount };
  }

  async getProfileReports(params?: {
    status?: string;
    assignedTo?: string;
    search?: string;
  }) {
    const status = (params?.status || 'OPEN').toUpperCase();
    const where: Prisma.ProfileReportWhereInput = {};
    if (status === 'OPEN') where.isResolved = false;
    else if (status === 'RESOLVED') where.isResolved = true;
    // ALL → no isResolved filter

    if (params?.assignedTo === 'unassigned') {
      where.assignedToUserId = null;
      where.isResolved = false;
    } else if (params?.assignedTo && params.assignedTo !== 'ALL') {
      where.assignedToUserId = params.assignedTo;
    }

    const search = params?.search?.trim();
    if (search) {
      where.OR = [
        { reason: { contains: search, mode: 'insensitive' } },
        { reporterEmail: { contains: search, mode: 'insensitive' } },
        { targetProfile: { candidateFullName: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const reports = await this.prisma.profileReport.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        reporterUser: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
        assignedToUser: {
          select: { id: true, fullName: true, email: true, role: true },
        },
        targetProfile: {
          select: {
            id: true,
            candidateFullName: true,
            candidateEmail: true,
            candidatePhone: true,
            createdByUser: {
              select: {
                id: true,
                fullName: true,
                email: true,
                role: true,
              },
            },
            candidateUser: {
              select: {
                id: true,
                fullName: true,
                email: true,
                role: true,
              },
            },
          },
        },
      },
    });

    return reports.map((report) => {
      const moderationTargetUser = report.targetProfile.candidateUser || report.targetProfile.createdByUser;
      return {
        id: report.id,
        reason: report.reason,
        reporterEmail: report.reporterEmail,
        createdAt: report.createdAt,
        isResolved: report.isResolved,
        resolvedAt: report.resolvedAt,
        adminNotes: report.adminNotes,
        assignedToUser: report.assignedToUser,
        reporterUser: report.reporterUser,
        targetProfile: {
          id: report.targetProfile.id,
          candidateFullName: report.targetProfile.candidateFullName,
          candidateEmail: report.targetProfile.candidateEmail,
          candidatePhone: report.targetProfile.candidatePhone,
        },
        moderationTargetUser,
      };
    });
  }

  async updateProfileReport(
    reportId: string,
    actorUserId: string,
    dto: { assignedToUserId?: string | null; adminNotes?: string },
  ) {
    const report = await this.prisma.profileReport.findUnique({ where: { id: reportId } });
    if (!report) throw new NotFoundException('Profile report not found');

    const data: Prisma.ProfileReportUpdateInput = {};
    if (dto.assignedToUserId !== undefined) {
      if (dto.assignedToUserId === null || dto.assignedToUserId === '') {
        data.assignedToUser = { disconnect: true };
      } else {
        const assignee = await this.prisma.user.findFirst({
          where: {
            id: dto.assignedToUserId,
            role: { in: ['ADMIN', 'STAFF'] },
          },
          select: { id: true },
        });
        if (!assignee) throw new BadRequestException('Assignee must be an ADMIN or STAFF user');
        data.assignedToUser = { connect: { id: assignee.id } };
      }
    }
    if (dto.adminNotes !== undefined) {
      data.adminNotes = dto.adminNotes?.trim() || null;
    }

    const updated = await this.prisma.profileReport.update({
      where: { id: reportId },
      data,
      include: {
        assignedToUser: { select: { id: true, fullName: true, email: true, role: true } },
      },
    });

    await this.prisma.adminAuditLog.create({
      data: {
        actorUserId,
        entityType: 'PROFILE_REPORT',
        entityId: reportId,
        action: 'profile_report_updated',
        metadataJson: {
          assignedToUserId: updated.assignedToUserId,
          adminNotes: updated.adminNotes,
        },
      },
    });

    return updated;
  }

  async resolveProfileReport(
    reportId: string,
    actorUserId: string,
    dto?: { adminNotes?: string },
  ) {
    const report = await this.prisma.profileReport.findUnique({ where: { id: reportId } });
    if (!report) {
      throw new NotFoundException('Profile report not found');
    }

    const notes = dto?.adminNotes?.trim() || report.adminNotes || null;

    await this.prisma.$transaction([
      this.prisma.profileReport.update({
        where: { id: reportId },
        data: {
          isResolved: true,
          resolvedAt: new Date(),
          resolvedByUserId: actorUserId,
          ...(notes ? { adminNotes: notes } : {}),
        },
      }),
      this.prisma.adminAuditLog.create({
        data: {
          actorUserId,
          entityType: 'PROFILE_REPORT',
          entityId: reportId,
          action: 'profile_report_resolved',
          metadataJson: {
            targetProfileId: report.targetProfileId,
            notes,
          },
        },
      }),
    ]);

    return { success: true };
  }

  async getBugReports(params?: {
    status?: string;
    category?: string;
    assignedTo?: string;
    search?: string;
  }) {
    const status = (params?.status || 'OPEN').toUpperCase();
    const where: Prisma.BugReportWhereInput = {};

    if (status === 'OPEN') {
      where.status = { in: ['OPEN', 'IN_PROGRESS'] };
    } else if (status === 'OPEN_ONLY') {
      where.status = 'OPEN';
    } else if (status === 'RESOLVED') {
      where.status = { in: ['RESOLVED', 'CLOSED'] };
    } else if (status !== 'ALL') {
      where.status = status as 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
    }

    if (params?.category && params.category !== 'ALL') {
      where.category = params.category as
        | 'CRASH'
        | 'DISPLAY'
        | 'FEATURE_BROKEN'
        | 'ACCOUNT_LOGIN'
        | 'PROFILE_PHOTOS'
        | 'CHAT'
        | 'SEARCH_MATCHING'
        | 'PERFORMANCE'
        | 'OTHER';
    }

    if (params?.assignedTo === 'unassigned') {
      where.assignedToUserId = null;
      where.status = { in: ['OPEN', 'IN_PROGRESS'] };
    } else if (params?.assignedTo && params.assignedTo !== 'ALL') {
      where.assignedToUserId = params.assignedTo;
    }

    const search = params?.search?.trim();
    if (search) {
      where.OR = [
        { description: { contains: search, mode: 'insensitive' } },
        { reporterEmail: { contains: search, mode: 'insensitive' } },
        { reporterUser: { fullName: { contains: search, mode: 'insensitive' } } },
        { reporterUser: { email: { contains: search, mode: 'insensitive' } } },
        { adminNotes: { contains: search, mode: 'insensitive' } },
      ];
    }

    const reports = await this.prisma.bugReport.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 150,
      include: {
        reporterUser: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true,
          },
        },
        assignedToUser: {
          select: { id: true, fullName: true, email: true, role: true },
        },
        attachments: {
          orderBy: { sortOrder: 'asc' },
          select: {
            id: true,
            url: true,
            storageKey: true,
            contentType: true,
            fileSizeBytes: true,
            sortOrder: true,
          },
        },
      },
    });

    return reports;
  }

  async getBugReport(reportId: string) {
    const report = await this.prisma.bugReport.findUnique({
      where: { id: reportId },
      include: {
        reporterUser: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true,
            createdAt: true,
          },
        },
        assignedToUser: {
          select: { id: true, fullName: true, email: true, role: true },
        },
        attachments: {
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
    if (!report) throw new NotFoundException('Bug report not found');
    return report;
  }

  async updateBugReport(
    reportId: string,
    actorUserId: string,
    dto: {
      assignedToUserId?: string | null;
      adminNotes?: string;
      status?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
    },
  ) {
    const report = await this.prisma.bugReport.findUnique({ where: { id: reportId } });
    if (!report) throw new NotFoundException('Bug report not found');

    const data: Prisma.BugReportUpdateInput = {};

    if (dto.assignedToUserId !== undefined) {
      if (dto.assignedToUserId === null || dto.assignedToUserId === '') {
        data.assignedToUser = { disconnect: true };
      } else {
        const assignee = await this.prisma.user.findFirst({
          where: {
            id: dto.assignedToUserId,
            role: { in: ['ADMIN', 'STAFF'] },
          },
          select: { id: true },
        });
        if (!assignee) throw new BadRequestException('Assignee must be an ADMIN or STAFF user');
        data.assignedToUser = { connect: { id: assignee.id } };
      }
    }

    if (dto.adminNotes !== undefined) {
      data.adminNotes = dto.adminNotes?.trim() || null;
    }

    if (dto.status) {
      data.status = dto.status;
      if (dto.status === 'RESOLVED' || dto.status === 'CLOSED') {
        data.resolvedAt = new Date();
        data.resolvedByUserId = actorUserId;
      } else if (report.status === 'RESOLVED' || report.status === 'CLOSED') {
        data.resolvedAt = null;
        data.resolvedByUserId = null;
      }
    }

    const updated = await this.prisma.bugReport.update({
      where: { id: reportId },
      data,
      include: {
        assignedToUser: { select: { id: true, fullName: true, email: true, role: true } },
        attachments: { orderBy: { sortOrder: 'asc' } },
        reporterUser: {
          select: { id: true, fullName: true, email: true, phone: true, role: true },
        },
      },
    });

    await this.prisma.adminAuditLog.create({
      data: {
        actorUserId,
        entityType: 'BUG_REPORT',
        entityId: reportId,
        action: 'bug_report_updated',
        metadataJson: {
          assignedToUserId: updated.assignedToUserId,
          status: updated.status,
          adminNotes: updated.adminNotes,
        },
      },
    });

    return updated;
  }

  async resolveBugReport(
    reportId: string,
    actorUserId: string,
    dto?: { adminNotes?: string; status?: 'RESOLVED' | 'CLOSED' },
  ) {
    const report = await this.prisma.bugReport.findUnique({ where: { id: reportId } });
    if (!report) throw new NotFoundException('Bug report not found');

    const notes = dto?.adminNotes?.trim() || report.adminNotes || null;
    const status = dto?.status || 'RESOLVED';

    await this.prisma.$transaction([
      this.prisma.bugReport.update({
        where: { id: reportId },
        data: {
          status,
          resolvedAt: new Date(),
          resolvedByUserId: actorUserId,
          ...(notes ? { adminNotes: notes } : {}),
        },
      }),
      this.prisma.adminAuditLog.create({
        data: {
          actorUserId,
          entityType: 'BUG_REPORT',
          entityId: reportId,
          action: 'bug_report_resolved',
          metadataJson: {
            status,
            notes,
            category: report.category,
            pageArea: report.pageArea,
          },
        },
      }),
    ]);

    return { success: true };
  }

  async getProductFeedback(params?: {
    status?: string;
    category?: string;
    rating?: string;
    assignedTo?: string;
    search?: string;
  }) {
    const status = (params?.status || 'OPEN').toUpperCase();
    const where: Prisma.ProductFeedbackWhereInput = {};

    if (status === 'OPEN') {
      where.status = { in: ['OPEN', 'IN_PROGRESS'] };
    } else if (status === 'OPEN_ONLY') {
      where.status = 'OPEN';
    } else if (status === 'RESOLVED') {
      where.status = { in: ['RESOLVED', 'CLOSED'] };
    } else if (status !== 'ALL') {
      where.status = status as 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
    }

    if (params?.category && params.category !== 'ALL') {
      where.category = params.category as
        | 'FEATURE_REQUEST'
        | 'UX_CONFUSING'
        | 'MATCHING_QUALITY'
        | 'KUNDALI'
        | 'CHAT_EXPERIENCE'
        | 'PRIVACY_TRUST'
        | 'FAMILY_FLOW'
        | 'ONBOARDING'
        | 'PRICING_VALUE'
        | 'PRAISE'
        | 'OTHER';
    }

    if (params?.rating && params.rating !== 'ALL') {
      const rating = Number(params.rating);
      if (Number.isInteger(rating) && rating >= 1 && rating <= 5) {
        where.rating = rating;
      }
    }

    if (params?.assignedTo === 'unassigned') {
      where.assignedToUserId = null;
      where.status = { in: ['OPEN', 'IN_PROGRESS'] };
    } else if (params?.assignedTo && params.assignedTo !== 'ALL') {
      where.assignedToUserId = params.assignedTo;
    }

    const search = params?.search?.trim();
    if (search) {
      where.OR = [
        { suggestions: { contains: search, mode: 'insensitive' } },
        { whatWorksWell: { contains: search, mode: 'insensitive' } },
        { featureWish: { contains: search, mode: 'insensitive' } },
        { reporterEmail: { contains: search, mode: 'insensitive' } },
        { reporterUser: { fullName: { contains: search, mode: 'insensitive' } } },
        { reporterUser: { email: { contains: search, mode: 'insensitive' } } },
        { adminNotes: { contains: search, mode: 'insensitive' } },
      ];
    }

    return this.prisma.productFeedback.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 150,
      include: {
        reporterUser: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true,
          },
        },
        assignedToUser: {
          select: { id: true, fullName: true, email: true, role: true },
        },
      },
    });
  }

  async updateProductFeedback(
    feedbackId: string,
    actorUserId: string,
    dto: {
      assignedToUserId?: string | null;
      adminNotes?: string;
      status?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
    },
  ) {
    const feedback = await this.prisma.productFeedback.findUnique({ where: { id: feedbackId } });
    if (!feedback) throw new NotFoundException('Product feedback not found');

    const data: Prisma.ProductFeedbackUpdateInput = {};

    if (dto.assignedToUserId !== undefined) {
      if (dto.assignedToUserId === null || dto.assignedToUserId === '') {
        data.assignedToUser = { disconnect: true };
      } else {
        const assignee = await this.prisma.user.findFirst({
          where: {
            id: dto.assignedToUserId,
            role: { in: ['ADMIN', 'STAFF'] },
          },
          select: { id: true },
        });
        if (!assignee) throw new BadRequestException('Assignee must be an ADMIN or STAFF user');
        data.assignedToUser = { connect: { id: assignee.id } };
      }
    }

    if (dto.adminNotes !== undefined) {
      data.adminNotes = dto.adminNotes?.trim() || null;
    }

    if (dto.status) {
      data.status = dto.status;
      if (dto.status === 'RESOLVED' || dto.status === 'CLOSED') {
        data.resolvedAt = new Date();
        data.resolvedByUserId = actorUserId;
      } else if (feedback.status === 'RESOLVED' || feedback.status === 'CLOSED') {
        data.resolvedAt = null;
        data.resolvedByUserId = null;
      }
    }

    const updated = await this.prisma.productFeedback.update({
      where: { id: feedbackId },
      data,
      include: {
        assignedToUser: { select: { id: true, fullName: true, email: true, role: true } },
        reporterUser: {
          select: { id: true, fullName: true, email: true, phone: true, role: true },
        },
      },
    });

    await this.prisma.adminAuditLog.create({
      data: {
        actorUserId,
        entityType: 'PRODUCT_FEEDBACK',
        entityId: feedbackId,
        action: 'product_feedback_updated',
        metadataJson: {
          assignedToUserId: updated.assignedToUserId,
          status: updated.status,
          adminNotes: updated.adminNotes,
        },
      },
    });

    return updated;
  }

  async resolveProductFeedback(
    feedbackId: string,
    actorUserId: string,
    dto?: { adminNotes?: string; status?: 'RESOLVED' | 'CLOSED' },
  ) {
    const feedback = await this.prisma.productFeedback.findUnique({ where: { id: feedbackId } });
    if (!feedback) throw new NotFoundException('Product feedback not found');

    const notes = dto?.adminNotes?.trim() || feedback.adminNotes || null;
    const status = dto?.status || 'RESOLVED';

    await this.prisma.$transaction([
      this.prisma.productFeedback.update({
        where: { id: feedbackId },
        data: {
          status,
          resolvedAt: new Date(),
          resolvedByUserId: actorUserId,
          ...(notes ? { adminNotes: notes } : {}),
        },
      }),
      this.prisma.adminAuditLog.create({
        data: {
          actorUserId,
          entityType: 'PRODUCT_FEEDBACK',
          entityId: feedbackId,
          action: 'product_feedback_resolved',
          metadataJson: {
            status,
            notes,
            category: feedback.category,
            rating: feedback.rating,
          },
        },
      }),
    ]);

    return { success: true };
  }

  async getFlaggedChatMessages() {
    const events = await this.prisma.chatModerationEvent.findMany({
      where: {
        eventType: {
          in: ['USER_FLAGGED', 'AUTO_FLAGGED'],
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 150,
      include: {
        message: {
          include: {
            senderUser: {
              select: {
                id: true,
                fullName: true,
                candidateProfile: {
                  select: {
                    id: true,
                    candidateFullName: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    const output = [];
    const seenMessages = new Set<string>();
    for (const event of events) {
      if (!event.message || !event.messageId) {
        continue;
      }
      if (!['FLAGGED', 'REVIEW_REQUIRED'].includes(event.message.moderationState)) {
        continue;
      }
      if (seenMessages.has(event.messageId)) continue;
      seenMessages.add(event.messageId);

      const context = await this.prisma.chatMessage.findMany({
        where: { conversationId: event.conversationId },
        orderBy: { sentAt: 'asc' },
        take: 40,
      });

      const index = context.findIndex((item) => item.id === event.messageId);
      const surrounding = context
        .slice(Math.max(0, index - 2), index + 3)
        .map((item) => ({
          id: item.id,
          senderUserId: item.senderUserId,
          previewText: this.moderationPreviewForAdmin(item),
          sentAt: item.sentAt,
          moderationState: item.moderationState,
        }));

      output.push({
        eventId: event.id,
        conversationId: event.conversationId,
        reasonCode: event.reasonCode,
        eventType: event.eventType,
        createdAt: event.createdAt,
        kind: 'CHAT',
        sender: {
          userId: event.message.senderUser.id,
          name:
            event.message.senderUser.candidateProfile?.candidateFullName ||
            event.message.senderUser.fullName ||
            'Candidate',
        },
        flaggedMessage: {
          id: event.message.id,
          previewText: this.moderationPreviewForAdmin(event.message),
          sentAt: event.message.sentAt,
          moderationState: event.message.moderationState,
        },
        surroundingContext: surrounding,
      });
      if (output.length >= 100) break;
    }

    return output;
  }

  async reviewFlaggedMessage(messageId: string, actorUserId: string) {
    const message = await this.assertMessageExists(messageId);

    await this.prisma.$transaction([
      this.prisma.chatMessage.update({
        where: { id: messageId },
        data: {
          moderationState: 'CLEAN',
          flaggedReason: null,
        },
      }),
      this.prisma.chatModerationEvent.create({
        data: {
          conversationId: message.conversationId,
          messageId,
          actorUserId,
          eventType: 'ADMIN_REVIEWED',
          reasonCode: 'admin_review_resolved',
        },
      }),
      this.prisma.adminAuditLog.create({
        data: {
          actorUserId,
          entityType: 'CHAT_MESSAGE',
          entityId: messageId,
          action: 'admin_reviewed_message',
          beforeJson: {
            moderationState: message.moderationState,
            flaggedReason: message.flaggedReason,
          },
          afterJson: {
            moderationState: 'CLEAN',
            flaggedReason: null,
          },
          metadataJson: {
            conversationId: message.conversationId,
          },
        },
      }),
    ]);

    return { success: true };
  }

  async hideFlaggedMessage(messageId: string, actorUserId: string) {
    const message = await this.assertMessageExists(messageId);

    await this.prisma.$transaction([
      this.prisma.chatMessage.update({
        where: { id: messageId },
        data: {
          moderationState: 'HIDDEN',
        },
      }),
      this.prisma.chatModerationEvent.create({
        data: {
          conversationId: message.conversationId,
          messageId,
          actorUserId,
          eventType: 'ADMIN_HIDDEN',
          reasonCode: 'admin_hidden_message',
        },
      }),
      this.prisma.adminAuditLog.create({
        data: {
          actorUserId,
          entityType: 'CHAT_MESSAGE',
          entityId: messageId,
          action: 'admin_hidden_message',
          beforeJson: {
            moderationState: message.moderationState,
            flaggedReason: message.flaggedReason,
          },
          afterJson: {
            moderationState: 'HIDDEN',
            flaggedReason: message.flaggedReason,
          },
          metadataJson: {
            conversationId: message.conversationId,
          },
        },
      }),
    ]);

    return { success: true };
  }

  async createCommunityManager(dto: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
    groupName: string;
    slug: string;
    description?: string;
  }) {
    const email = dto.email.trim().toLowerCase();
    const slug = dto.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');

    const existingUser = await this.prisma.user.findFirst({ where: { email } });
    if (existingUser) throw new BadRequestException('User with this email already exists');

    const existingSlug = await this.prisma.communityManager.findFirst({ where: { slug } });
    if (existingSlug) throw new BadRequestException('This slug is already taken');

    const bcrypt = require('bcryptjs');
    const passwordHash = await bcrypt.hash(dto.password, 10);

    const result = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          role: 'COMMUNITY_MANAGER',
          fullName: dto.fullName,
          email,
          phone: dto.phone?.replace(/\D/g, '') || null,
          passwordHash,
        },
      });

      const cm = await tx.communityManager.create({
        data: {
          userId: user.id,
          groupName: dto.groupName,
          slug,
          phone: dto.phone,
          description: dto.description,
        },
      });

      return { user, cm };
    });

    return {
      id: result.cm.id,
      userId: result.user.id,
      email: result.user.email,
      fullName: result.user.fullName,
      groupName: result.cm.groupName,
      slug: result.cm.slug,
    };
  }

  async listCommunityManagers() {
    const managers = await this.prisma.communityManager.findMany({
      include: {
        user: {
          select: { id: true, fullName: true, email: true, phone: true, isActive: true, isBanned: true, createdAt: true },
        },
        _count: { select: { referredUsers: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return managers.map((m) => ({
      id: m.id,
      userId: m.user.id,
      fullName: m.user.fullName,
      email: m.user.email,
      phone: m.user.phone,
      groupName: m.groupName,
      slug: m.slug,
      description: m.description,
      isActive: m.isActive,
      referralCount: m._count.referredUsers,
      createdAt: m.createdAt,
    }));
  }

  async listCommunityManagerTeam(communityManagerId: string) {
    const cm = await this.prisma.communityManager.findUnique({
      where: { id: communityManagerId },
      select: { id: true, groupName: true },
    });
    if (!cm) throw new NotFoundException('Community manager not found');

    const members = await this.prisma.communityOrgMember.findMany({
      where: { communityManagerId, isActive: true },
      include: {
        user: {
          select: { id: true, fullName: true, email: true, phone: true, isActive: true, createdAt: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return {
      communityManagerId: cm.id,
      groupName: cm.groupName,
      members: members.map((m) => ({
        id: m.id,
        userId: m.user.id,
        fullName: m.user.fullName,
        email: m.user.email,
        phone: m.user.phone,
        role: m.role,
        isActive: m.isActive && m.user.isActive,
        createdAt: m.createdAt,
      })),
    };
  }

  async addCommunityManagerTeamMember(
    communityManagerId: string,
    dto: {
      fullName: string;
      email: string;
      phone?: string;
      password: string;
      role?: 'ADMIN' | 'STAFF';
    },
  ) {
    const cm = await this.prisma.communityManager.findUnique({
      where: { id: communityManagerId },
      select: { id: true, isActive: true },
    });
    if (!cm) throw new NotFoundException('Community manager not found');
    if (cm.isActive === false) {
      throw new BadRequestException('Cannot add staff to an inactive community organization');
    }

    const email = dto.email.trim().toLowerCase();
    if (!email) throw new BadRequestException('Email is required');
    const existing = await this.prisma.user.findFirst({ where: { email } });
    if (existing) throw new BadRequestException('A user with this email already exists');

    const bcrypt = require('bcryptjs');
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const phone = dto.phone ? dto.phone.replace(/\D/g, '') : null;

    const result = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          role: 'COMMUNITY_MANAGER',
          fullName: dto.fullName.trim(),
          email,
          phone,
          phoneCountryCode: phone ? '91' : null,
          passwordHash,
          isActive: true,
        },
      });
      const member = await tx.communityOrgMember.create({
        data: {
          communityManagerId: cm.id,
          userId: user.id,
          role: (dto.role || 'STAFF') as any,
        },
      });
      return { user, member };
    });

    return {
      id: result.member.id,
      userId: result.user.id,
      email: result.user.email,
      fullName: result.user.fullName,
      role: result.member.role,
    };
  }

  async updateCommunityManager(id: string, dto: { groupName?: string; slug?: string; description?: string; isActive?: boolean }) {
    const cm = await this.prisma.communityManager.findUnique({ where: { id } });
    if (!cm) throw new NotFoundException('Community manager not found');

    const data: any = {};
    if (dto.groupName !== undefined) data.groupName = dto.groupName;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (dto.slug !== undefined) {
      const slug = dto.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
      const existing = await this.prisma.communityManager.findFirst({ where: { slug, id: { not: id } } });
      if (existing) throw new BadRequestException('This slug is already taken');
      data.slug = slug;
    }

    return this.prisma.communityManager.update({ where: { id }, data });
  }

  async deactivateCommunityManager(id: string) {
    const cm = await this.prisma.communityManager.findUnique({ where: { id } });
    if (!cm) throw new NotFoundException('Community manager not found');

    await this.prisma.communityManager.update({
      where: { id },
      data: { isActive: false },
    });

    await this.prisma.user.update({
      where: { id: cm.userId },
      data: { isActive: false },
    });

    return { message: 'Community manager deactivated' };
  }

  // ──── Community networks (cross-CM visibility) ────

  async listCommunityNetworks() {
    const networks = await this.prisma.communityNetwork.findMany({
      include: {
        members: {
          include: {
            communityManager: {
              select: {
                id: true,
                groupName: true,
                slug: true,
                isActive: true,
                _count: { select: { referredUsers: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return networks.map((n) => ({
      id: n.id,
      name: n.name,
      description: n.description,
      isActive: n.isActive,
      createdAt: n.createdAt,
      members: n.members.map((m) => ({
        membershipId: m.id,
        id: m.communityManager.id,
        groupName: m.communityManager.groupName,
        slug: m.communityManager.slug,
        isActive: m.communityManager.isActive,
        referralCount: m.communityManager._count.referredUsers,
      })),
    }));
  }

  async createCommunityNetwork(dto: { name: string; description?: string }) {
    const name = (dto.name || '').trim();
    if (!name) throw new BadRequestException('Network name is required');

    return this.prisma.communityNetwork.create({
      data: {
        name,
        description: dto.description?.trim() || null,
      },
    });
  }

  async updateCommunityNetwork(
    id: string,
    dto: { name?: string; description?: string; isActive?: boolean },
  ) {
    const network = await this.prisma.communityNetwork.findUnique({ where: { id } });
    if (!network) throw new NotFoundException('Network not found');

    const data: { name?: string; description?: string | null; isActive?: boolean } = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.description !== undefined) data.description = dto.description?.trim() || null;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;

    return this.prisma.communityNetwork.update({ where: { id }, data });
  }

  async addCommunityNetworkMember(networkId: string, communityManagerId: string) {
    const network = await this.prisma.communityNetwork.findUnique({ where: { id: networkId } });
    if (!network) throw new NotFoundException('Network not found');

    const cm = await this.prisma.communityManager.findUnique({ where: { id: communityManagerId } });
    if (!cm) throw new NotFoundException('Community manager not found');

    try {
      return await this.prisma.communityNetworkMember.create({
        data: { networkId, communityManagerId },
      });
    } catch {
      throw new BadRequestException('Manager is already in this network');
    }
  }

  async removeCommunityNetworkMember(networkId: string, communityManagerId: string) {
    const membership = await this.prisma.communityNetworkMember.findUnique({
      where: {
        networkId_communityManagerId: { networkId, communityManagerId },
      },
    });
    if (!membership) throw new NotFoundException('Membership not found');
    await this.prisma.communityNetworkMember.delete({ where: { id: membership.id } });
    return { message: 'Removed from network' };
  }

  /** Super-admin partner health metrics */
  async getCommunityCrmMetrics() {
    const managers = await this.prisma.communityManager.findMany({
      where: { isActive: true },
      include: {
        _count: { select: { referredUsers: true } },
        networkMemberships: { select: { networkId: true } },
      },
      orderBy: { groupName: 'asc' },
    });

    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const [monthReferrals, adoptStats, introStats, readyCount] = await Promise.all([
      this.prisma.user.groupBy({
        by: ['referredByManagerId'],
        where: {
          referredByManagerId: { not: null },
          createdAt: { gte: monthStart },
        },
        _count: { _all: true },
      }),
      this.prisma.communityAdoptRequest.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      this.prisma.communityIntro.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      this.prisma.user.count({
        where: {
          referredByManagerId: { not: null },
          crmStatus: 'READY_TO_MATCH',
        },
      }),
    ]);

    const monthMap = new Map(
      monthReferrals.map((r) => [r.referredByManagerId, r._count._all]),
    );

    return {
      readyToMatch: readyCount,
      adopts: Object.fromEntries(adoptStats.map((a) => [a.status, a._count._all])),
      intros: Object.fromEntries(introStats.map((i) => [i.status, i._count._all])),
      communities: managers.map((m) => ({
        id: m.id,
        groupName: m.groupName,
        slug: m.slug,
        totalReferrals: m._count.referredUsers,
        referralsThisMonth: monthMap.get(m.id) || 0,
        networkCount: m.networkMemberships.length,
      })),
    };
  }

  /** Platform-wide community CRM oversight for admin governance. */
  async getCommunityOversight(days = 30) {
    const windowDays = Math.min(Math.max(days, 7), 365);
    const since = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);
    const staleBefore = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const base = await this.getCommunityCrmMetrics();

    const [
      attributionInWindow,
      staleByManager,
      signupsByManager,
      linkVisitsByManager,
      pendingAdopts,
      pendingIntroCount,
      recentCrmAudits,
    ] = await Promise.all([
      this.prisma.referralAttributionLog.findMany({
        where: { createdAt: { gte: since } },
        orderBy: { createdAt: 'desc' },
        take: 200,
        include: {
          communityManager: { select: { id: true, groupName: true, slug: true } },
          user: { select: { id: true, fullName: true } },
        },
      }),
      this.prisma.user.groupBy({
        by: ['referredByManagerId'],
        where: {
          referredByManagerId: { not: null },
          crmStatus: 'NEW',
          createdAt: { lt: staleBefore },
        },
        _count: { _all: true },
      }),
      this.prisma.referralAttributionLog.groupBy({
        by: ['communityManagerId'],
        where: {
          createdAt: { gte: since },
          eventType: {
            in: [
              ReferralAttributionEventType.SIGNUP_ATTRIBUTED,
              ReferralAttributionEventType.CRM_MANUAL_ADD,
            ],
          },
          communityManagerId: { not: null },
        },
        _count: { _all: true },
      }),
      this.prisma.referralAttributionLog.groupBy({
        by: ['communityManagerId'],
        where: {
          createdAt: { gte: since },
          eventType: ReferralAttributionEventType.SLUG_VALIDATED,
          communityManagerId: { not: null },
        },
        _count: { _all: true },
      }),
      this.prisma.communityAdoptRequest.findMany({
        where: { status: 'PENDING' },
        orderBy: { requestedAt: 'desc' },
        take: 25,
        include: {
          requestingManager: { select: { id: true, groupName: true, slug: true } },
          profile: {
            select: {
              id: true,
              candidateFullName: true,
              candidateUser: {
                select: {
                  referredByManager: { select: { groupName: true } },
                },
              },
            },
          },
        },
      }),
      this.prisma.communityIntro.count({ where: { status: 'PENDING' } }),
      this.prisma.communityCrmAuditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 40,
        include: {
          actor: { select: { id: true, fullName: true, email: true } },
          communityManager: { select: { id: true, groupName: true, slug: true } },
        },
      }),
    ]);

    const linkVisits = attributionInWindow.filter(
      (l) => l.eventType === ReferralAttributionEventType.SLUG_VALIDATED,
    ).length;
    const signupsComplete = attributionInWindow.filter(
      (l) =>
        l.eventType === ReferralAttributionEventType.SIGNUP_ATTRIBUTED
        || l.eventType === ReferralAttributionEventType.CRM_MANUAL_ADD,
    ).length;

    const sourceCounts: Record<string, number> = {};
    for (const log of attributionInWindow) {
      if (
        log.eventType !== ReferralAttributionEventType.SIGNUP_ATTRIBUTED
        && log.eventType !== ReferralAttributionEventType.CRM_MANUAL_ADD
      ) {
        continue;
      }
      const key = log.source || 'UNKNOWN';
      sourceCounts[key] = (sourceCounts[key] || 0) + 1;
    }

    const staleMap = new Map(
      staleByManager.map((row) => [row.referredByManagerId, row._count._all]),
    );
    const signupMap = new Map(
      signupsByManager.map((row) => [row.communityManagerId, row._count._all]),
    );
    const linkMap = new Map(
      linkVisitsByManager.map((row) => [row.communityManagerId, row._count._all]),
    );

    return {
      ...base,
      windowDays,
      funnel: {
        linkVisits,
        signupsComplete,
        conversionPct:
          linkVisits > 0 ? Math.round((signupsComplete / linkVisits) * 100) : null,
      },
      sourceCounts: Object.entries(sourceCounts).map(([source, count]) => ({
        source,
        count,
      })),
      communities: (base.communities || []).map((c) => {
        const cmLinkVisits = linkMap.get(c.id) || 0;
        const cmSignups = signupMap.get(c.id) || 0;
        return {
          ...c,
          linkVisits: cmLinkVisits,
          signupsInWindow: cmSignups,
          conversionPct:
            cmLinkVisits > 0 ? Math.round((cmSignups / cmLinkVisits) * 100) : null,
          staleNew: staleMap.get(c.id) || 0,
        };
      }),
      governance: {
        pendingAdoptCount: pendingAdopts.length,
        pendingIntroCount,
        pendingAdopts: pendingAdopts.map((row) => ({
          id: row.id,
          requestedAt: row.requestedAt,
          requestingManager: row.requestingManager,
          profileId: row.profileId,
          candidateName: row.profile?.candidateFullName,
          originManager: row.profile?.candidateUser?.referredByManager?.groupName || null,
        })),
      },
      recentAttribution: attributionInWindow.slice(0, 30).map((log) => ({
        id: log.id,
        eventType: log.eventType,
        source: log.source,
        referralSlug: log.referralSlug,
        createdAt: log.createdAt,
        communityManager: log.communityManager,
        user: log.user,
      })),
      recentCrmAudits: recentCrmAudits.map((log) => ({
        id: log.id,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        createdAt: log.createdAt,
        meta: log.meta,
        actor: log.actor,
        communityManager: log.communityManager,
      })),
    };
  }

  async reassignCommunityReferral(
    actorUserId: string,
    userId: string,
    communityManagerId: string,
  ) {
    const [user, cm] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, fullName: true, referredByManagerId: true, crmStatus: true },
      }),
      this.prisma.communityManager.findUnique({
        where: { id: communityManagerId },
        select: { id: true, groupName: true, slug: true, isActive: true },
      }),
    ]);

    if (!user) throw new NotFoundException('User not found');
    if (!cm || !cm.isActive) {
      throw new NotFoundException('Community manager not found or inactive');
    }

    const previousManagerId = user.referredByManagerId;

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        referredByManagerId: communityManagerId,
        ...(user.crmStatus ? {} : { crmStatus: 'NEW' }),
      },
    });

    try {
      await this.prisma.adminAuditLog.create({
        data: {
          actorUserId,
          entityType: 'USER',
          entityId: userId,
          action: 'REFERRAL_REASSIGNED',
          beforeJson: { referredByManagerId: previousManagerId },
          afterJson: {
            referredByManagerId: communityManagerId,
            groupName: cm.groupName,
            slug: cm.slug,
          },
        },
      });

      await this.prisma.communityCrmAuditLog.create({
        data: {
          communityManagerId,
          actorUserId,
          action: 'REFERRAL_ATTRIBUTED',
          entityType: 'USER',
          entityId: userId,
          meta: {
            source: 'ADMIN_REASSIGN',
            previousManagerId,
            referralSlug: cm.slug,
          },
        },
      });

      if (previousManagerId && previousManagerId !== communityManagerId) {
        await this.prisma.communityCrmAuditLog.create({
          data: {
            communityManagerId: previousManagerId,
            actorUserId,
            action: 'REFERRAL_ATTRIBUTED',
            entityType: 'USER',
            entityId: userId,
            meta: {
              source: 'ADMIN_REASSIGN_OUT',
              newManagerId: communityManagerId,
            },
          },
        });
      }
    } catch {
      // attribution change must succeed even if audit fails
    }

    return {
      userId,
      fullName: user.fullName,
      previousManagerId,
      communityManagerId,
      groupName: cm.groupName,
      slug: cm.slug,
    };
  }

  /** Super-admin god view: all community referrals with attribution (paginated). */
  async listAllCommunityReferrals(params?: {
    search?: string;
    page?: number;
    pageSize?: number;
    limit?: number;
  }) {
    const pageSize = Math.min(
      Math.max(Number(params?.pageSize || params?.limit) || 25, 1),
      100,
    );
    const page = Math.max(Number(params?.page) || 1, 1);
    const search = params?.search?.trim();

    const where = {
      referredByManagerId: { not: null },
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' as const } },
              { email: { contains: search, mode: 'insensitive' as const } },
              { phone: { contains: search } },
            ],
          }
        : {}),
    };

    const total = await this.prisma.user.count({ where });
    const pageCount = Math.max(1, Math.ceil(total / pageSize) || 1);
    const safePage = Math.min(page, pageCount);

    const users = await this.prisma.user.findMany({
      where,
      include: {
        referredByManager: {
          select: { id: true, groupName: true, slug: true },
        },
        candidateProfile: {
          select: {
            id: true,
            candidateGender: true,
            maritalStatus: true,
            community: true,
            currentCity: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (safePage - 1) * pageSize,
      take: pageSize,
    });

    return {
      items: users.map((u) => ({
        userId: u.id,
        fullName: u.fullName,
        email: u.email,
        phone: u.phone,
        crmStatus: u.crmStatus,
        createdAt: u.createdAt,
        profileId: u.candidateProfile?.id ?? null,
        gender: u.candidateProfile?.candidateGender || u.gender,
        maritalStatus: u.candidateProfile?.maritalStatus ?? null,
        community: u.candidateProfile?.community ?? null,
        currentCity: u.candidateProfile?.currentCity ?? null,
        originManager: u.referredByManager,
      })),
      total,
      page: safePage,
      pageSize,
      pageCount,
    };
  }

  async getPlatformMetrics() {
    const now = new Date();
    const day7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const day30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      usersTotal,
      users7d,
      users30d,
      profilesTotal,
      verificationByStatus,
      interests7d,
      likes7d,
      chatsStarted7d,
      openReports,
      openFlaggedMessages,
      pendingVerifications,
      invitesPending,
      invitesAccepted30d,
      blocksTotal,
      blocks30d,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { createdAt: { gte: day7 } } }),
      this.prisma.user.count({ where: { createdAt: { gte: day30 } } }),
      this.prisma.profile.count(),
      this.prisma.profile.groupBy({
        by: ['verificationStatus'],
        _count: { _all: true },
      }),
      this.prisma.profileInteraction.count({
        where: { type: 'INTEREST', createdAt: { gte: day7 } },
      }),
      this.prisma.profileInteraction.count({
        where: { type: 'LIKE', createdAt: { gte: day7 } },
      }),
      this.prisma.chatConversation.count({ where: { createdAt: { gte: day7 } } }),
      this.prisma.profileReport.count({ where: { isResolved: false } }),
      this.prisma.chatMessage.count({
        where: { moderationState: { in: ['FLAGGED', 'REVIEW_REQUIRED'] } },
      }),
      this.prisma.verificationDocument.count({ where: { status: 'PENDING_REVIEW' } }),
      this.prisma.profileInvite.count({ where: { status: 'PENDING' } }),
      this.prisma.profileInvite.count({
        where: { status: 'ACCEPTED', acceptedAt: { gte: day30 } },
      }),
      this.prisma.profileBlock.count(),
      this.prisma.profileBlock.count({ where: { createdAt: { gte: day30 } } }),
    ]);

    const verificationFunnel = Object.fromEntries(
      verificationByStatus.map((row) => [row.verificationStatus, row._count._all]),
    );

    return {
      users: { total: usersTotal, last7d: users7d, last30d: users30d },
      profiles: { total: profilesTotal },
      verificationFunnel,
      engagement7d: {
        interests: interests7d,
        likes: likes7d,
        chatsStarted: chatsStarted7d,
      },
      queues: {
        openReports,
        openFlaggedMessages,
        pendingVerifications,
        invitesPending,
      },
      invites: { pending: invitesPending, accepted30d: invitesAccepted30d },
      blocks: { total: blocksTotal, last30d: blocks30d },
      generatedAt: now.toISOString(),
    };
  }

  async getReportAnalytics() {
    const [topTargets, topReporters, openByAge, recentBlocks, abuseSignals] = await Promise.all([
      this.prisma.profileReport.groupBy({
        by: ['targetProfileId'],
        _count: { _all: true },
        orderBy: { _count: { targetProfileId: 'desc' } },
        take: 10,
      }),
      this.prisma.profileReport.groupBy({
        by: ['reporterUserId'],
        _count: { _all: true },
        orderBy: { _count: { reporterUserId: 'desc' } },
        take: 10,
      }),
      this.prisma.profileReport.findMany({
        where: { isResolved: false },
        orderBy: { createdAt: 'asc' },
        take: 20,
        select: {
          id: true,
          reason: true,
          createdAt: true,
          targetProfile: { select: { id: true, candidateFullName: true } },
        },
      }),
      this.prisma.profileBlock.findMany({
        orderBy: { createdAt: 'desc' },
        take: 15,
        include: {
          blockerUser: { select: { id: true, fullName: true, email: true } },
          blockedProfile: { select: { id: true, candidateFullName: true } },
        },
      }),
      this.prisma.chatAbuseSignal.findMany({
        orderBy: { createdAt: 'desc' },
        take: 15,
        include: {
          user: { select: { id: true, fullName: true, email: true } },
        },
      }),
    ]);

    const profileIds = topTargets.map((t) => t.targetProfileId);
    const reporterIds = topReporters.map((t) => t.reporterUserId);
    const [profiles, reporters] = await Promise.all([
      this.prisma.profile.findMany({
        where: { id: { in: profileIds } },
        select: { id: true, candidateFullName: true, candidateEmail: true },
      }),
      this.prisma.user.findMany({
        where: { id: { in: reporterIds } },
        select: { id: true, fullName: true, email: true },
      }),
    ]);
    const profileMap = Object.fromEntries(profiles.map((p) => [p.id, p]));
    const reporterMap = Object.fromEntries(reporters.map((u) => [u.id, u]));

    return {
      topReportedProfiles: topTargets.map((row) => ({
        profileId: row.targetProfileId,
        reportCount: row._count._all,
        profile: profileMap[row.targetProfileId] || null,
      })),
      topReporters: topReporters.map((row) => ({
        userId: row.reporterUserId,
        reportCount: row._count._all,
        user: reporterMap[row.reporterUserId] || null,
      })),
      oldestOpenReports: openByAge,
      recentBlocks: recentBlocks.map((b) => ({
        id: b.id,
        createdAt: b.createdAt,
        blocker: b.blockerUser,
        blockedProfile: b.blockedProfile,
      })),
      recentAbuseSignals: abuseSignals.map((s) => ({
        id: s.id,
        signalType: s.signalType,
        score: s.score,
        createdAt: s.createdAt,
        user: s.user,
      })),
    };
  }

  async listInvites(params?: {
    status?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }) {
    const pageSize = Math.min(Math.max(Number(params?.pageSize) || 25, 1), 100);
    const page = Math.max(Number(params?.page) || 1, 1);
    const status = (params?.status || 'PENDING').toUpperCase();
    const search = params?.search?.trim();

    // Mark time-expired pending invites
    await this.prisma.profileInvite.updateMany({
      where: {
        status: 'PENDING',
        expiresAt: { lte: new Date() },
      },
      data: { status: 'EXPIRED' },
    });

    const where: Prisma.ProfileInviteWhereInput = {};
    if (status !== 'ALL') {
      where.status = status as any;
    }
    if (search) {
      where.OR = [
        { inviteEmail: { contains: search, mode: 'insensitive' } },
        { invitePhone: { contains: search } },
        { token: { contains: search } },
        { profile: { candidateFullName: { contains: search, mode: 'insensitive' } } },
        { sender: { fullName: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const total = await this.prisma.profileInvite.count({ where });
    const pageCount = Math.max(1, Math.ceil(total / pageSize) || 1);
    const safePage = Math.min(page, pageCount);

    const items = await this.prisma.profileInvite.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (safePage - 1) * pageSize,
      take: pageSize,
      include: {
        sender: { select: { id: true, fullName: true, email: true, role: true } },
        profile: {
          select: {
            id: true,
            candidateFullName: true,
            candidateEmail: true,
            candidatePhone: true,
          },
        },
      },
    });

    return {
      items: items.map((inv) => ({
        id: inv.id,
        token: inv.token,
        status: inv.status,
        inviteEmail: inv.inviteEmail,
        invitePhone: inv.invitePhone,
        expiresAt: inv.expiresAt,
        acceptedAt: inv.acceptedAt,
        createdAt: inv.createdAt,
        otpVerifiedAt: inv.otpVerifiedAt,
        sender: inv.sender,
        profile: inv.profile,
      })),
      total,
      page: safePage,
      pageSize,
      pageCount,
    };
  }

  async expireInvite(inviteId: string, actorUserId: string) {
    const invite = await this.prisma.profileInvite.findUnique({ where: { id: inviteId } });
    if (!invite) throw new NotFoundException('Invite not found');
    if (invite.status !== 'PENDING') {
      throw new BadRequestException('Only pending invites can be expired');
    }
    const updated = await this.prisma.profileInvite.update({
      where: { id: inviteId },
      data: { status: 'EXPIRED', expiresAt: new Date() },
    });
    await this.prisma.adminAuditLog.create({
      data: {
        actorUserId,
        entityType: 'USER',
        entityId: invite.senderId,
        action: 'invite_expired_by_admin',
        metadataJson: { inviteId, profileId: invite.profileId },
      },
    });
    return updated;
  }

  async extendInvite(inviteId: string, actorUserId: string, days = 7) {
    const invite = await this.prisma.profileInvite.findUnique({ where: { id: inviteId } });
    if (!invite) throw new NotFoundException('Invite not found');
    if (invite.status === 'ACCEPTED') {
      throw new BadRequestException('Accepted invites cannot be extended');
    }
    const expiresAt = new Date(Date.now() + Math.max(1, days) * 24 * 60 * 60 * 1000);
    const updated = await this.prisma.profileInvite.update({
      where: { id: inviteId },
      data: { status: 'PENDING', expiresAt },
    });
    await this.prisma.adminAuditLog.create({
      data: {
        actorUserId,
        entityType: 'USER',
        entityId: invite.senderId,
        action: 'invite_extended_by_admin',
        metadataJson: { inviteId, expiresAt, days },
      },
    });
    return updated;
  }

  async resendInviteDelivery(inviteId: string, actorUserId: string) {
    const result = await this.inviteService.adminResendInviteEmail(inviteId);
    await this.prisma.adminAuditLog.create({
      data: {
        actorUserId,
        entityType: 'USER',
        entityId: result.senderId,
        action: 'invite_resent_by_admin',
        metadataJson: { inviteId, inviteEmail: result.inviteEmail },
      },
    });
    return { success: true, inviteEmail: result.inviteEmail, expiresAt: result.expiresAt };
  }

  async listVerificationRetention(params?: { view?: string }) {
    const view = (params?.view || 'DUE').toUpperCase();
    const now = new Date();
    const in7d = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    let where: Prisma.VerificationDocumentWhereInput = {};
    if (view === 'DUE') {
      where = {
        status: { in: ['APPROVED', 'REJECTED', 'EXPIRED'] },
        deleteAfter: { lte: in7d },
        purgedAt: null,
      };
    } else if (view === 'PURGED') {
      where = { status: 'PURGED' };
    } else if (view === 'PENDING_UPLOAD') {
      where = { status: 'PENDING_UPLOAD' };
    } else {
      where = { status: { not: 'PENDING_REVIEW' } };
    }

    const [items, dueCount, purgedCount, pendingUploadCount] = await Promise.all([
      this.prisma.verificationDocument.findMany({
        where,
        orderBy: view === 'PURGED' ? { purgedAt: 'desc' } : { deleteAfter: 'asc' },
        take: 100,
        select: {
          id: true,
          profileId: true,
          status: true,
          originalFileName: true,
          mimeType: true,
          byteSize: true,
          submittedAt: true,
          reviewedAt: true,
          deleteAfter: true,
          purgedAt: true,
          uploadExpiresAt: true,
          profile: {
            select: {
              candidateFullName: true,
              candidateEmail: true,
              verificationStatus: true,
            },
          },
        },
      }),
      this.prisma.verificationDocument.count({
        where: {
          status: { in: ['APPROVED', 'REJECTED', 'EXPIRED'] },
          deleteAfter: { lte: in7d },
          purgedAt: null,
        },
      }),
      this.prisma.verificationDocument.count({ where: { status: 'PURGED' } }),
      this.prisma.verificationDocument.count({ where: { status: 'PENDING_UPLOAD' } }),
    ]);

    return {
      items,
      summary: { dueCount, purgedCount, pendingUploadCount },
      view,
    };
  }

  async listStaffDirectory() {
    const staff = await this.prisma.user.findMany({
      where: { role: Role.STAFF },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        isActive: true,
        isBanned: true,
        lastSeenAt: true,
        createdAt: true,
        adminNotes: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    const ids = staff.map((row) => row.id);
    if (ids.length === 0) return { items: [] };

    const now = new Date();
    const [sessionGroups, batches] = await Promise.all([
      this.prisma.authSession.groupBy({
        by: ['userId'],
        where: {
          userId: { in: ids },
          revokedAt: null,
          expiresAt: { gt: now },
        },
        _count: { _all: true },
      }),
      this.prisma.adminAuditLog.findMany({
        where: {
          actorUserId: { in: ids },
          action: STAFF_BULK_SIGNUP_ACTION,
        },
        select: { actorUserId: true, metadataJson: true, afterJson: true },
      }),
    ]);

    const sessionByUser = new Map(sessionGroups.map((row) => [row.userId, row._count._all]));
    const createdByUser = new Map<string, number>();
    for (const batch of batches) {
      if (!batch.actorUserId) continue;
      const counts = batchCounts(batch.metadataJson, batch.afterJson);
      createdByUser.set(batch.actorUserId, (createdByUser.get(batch.actorUserId) || 0) + counts.created);
    }

    return {
      items: staff.map((row) => ({
        ...row,
        activeSessionCount: sessionByUser.get(row.id) || 0,
        createdProfilesCount: createdByUser.get(row.id) || 0,
      })),
    };
  }

  async getStaffActivity(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const [batches, assignedReports, assignedBugs, auditAgainst] = await Promise.all([
      this.prisma.adminAuditLog.findMany({
        where: { actorUserId: userId, action: STAFF_BULK_SIGNUP_ACTION },
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: {
          id: true,
          createdAt: true,
          metadataJson: true,
          afterJson: true,
        },
      }),
      this.prisma.profileReport.findMany({
        where: { assignedToUserId: userId },
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: {
          id: true,
          reason: true,
          isResolved: true,
          createdAt: true,
          targetProfile: { select: { id: true, candidateFullName: true } },
        },
      }),
      this.prisma.bugReport.findMany({
        where: { assignedToUserId: userId },
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: {
          id: true,
          description: true,
          status: true,
          createdAt: true,
        },
      }),
      this.prisma.adminAuditLog.findMany({
        where: { entityType: 'USER', entityId: userId },
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: {
          id: true,
          action: true,
          createdAt: true,
          actorUser: { select: { fullName: true, email: true } },
        },
      }),
    ]);

    return {
      batches: batches.map((batch) => ({
        id: batch.id,
        createdAt: batch.createdAt,
        ...batchCounts(batch.metadataJson, batch.afterJson),
      })),
      assignedReports,
      assignedBugs,
      auditAgainst,
    };
  }

  async resetStaffPassword(
    userId: string,
    actorUserId: string,
    temporaryPassword?: string,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, fullName: true, email: true, phone: true },
    });
    if (!user) throw new NotFoundException('User not found');
    if (user.role !== Role.STAFF) {
      throw new BadRequestException('Password reset from this tool is limited to STAFF accounts');
    }

    const nextPassword = String(temporaryPassword || '').trim() || generateTemporaryPassword();
    if (nextPassword.length < 8) {
      throw new BadRequestException('Temporary password must be at least 8 characters');
    }

    const passwordHash = await bcrypt.hash(nextPassword, 10);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: {
          passwordHash,
          tokenVersion: { increment: 1 },
        },
      }),
      this.prisma.authSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
      this.prisma.adminAuditLog.create({
        data: {
          actorUserId,
          entityType: 'USER',
          entityId: userId,
          action: 'USER_PASSWORD_RESET',
          metadataJson: { role: user.role },
        },
      }),
    ]);

    return {
      userId: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      temporaryPassword: nextPassword,
    };
  }

  async listAssignableStaff() {
    return this.prisma.user.findMany({
      where: {
        role: { in: ['ADMIN', 'STAFF'] },
        isActive: true,
        isBanned: false,
      },
      select: { id: true, fullName: true, email: true, role: true },
      orderBy: { fullName: 'asc' },
      take: 100,
    });
  }

  async listPlayEarlyAccess(params?: {
    status?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }) {
    const pageSize = Math.min(Math.max(Number(params?.pageSize) || 25, 1), 100);
    const page = Math.max(Number(params?.page) || 1, 1);
    const status = (params?.status || 'PENDING').toUpperCase();
    const search = params?.search?.trim();

    const where: Prisma.PlayEarlyAccessRequestWhereInput = {};
    if (status !== 'ALL') {
      where.status = status as any;
    }
    if (search) {
      where.email = { contains: search, mode: 'insensitive' };
    }

    const total = await this.prisma.playEarlyAccessRequest.count({ where });
    const pageCount = Math.max(1, Math.ceil(total / pageSize) || 1);
    const safePage = Math.min(page, pageCount);

    const items = await this.prisma.playEarlyAccessRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (safePage - 1) * pageSize,
      take: pageSize,
    });

    return {
      items,
      total,
      page: safePage,
      pageSize,
      pageCount,
    };
  }

  async updatePlayEarlyAccess(
    id: string,
    actorUserId: string,
    body?: {
      status?: 'PENDING' | 'INVITED' | 'DECLINED';
      adminNotes?: string;
    },
  ) {
    const existing = await this.prisma.playEarlyAccessRequest.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Play early-access request not found');

    const nextStatus = body?.status || existing.status;
    const notes =
      body?.adminNotes !== undefined
        ? String(body.adminNotes || '').trim() || null
        : existing.adminNotes;

    const updated = await this.prisma.playEarlyAccessRequest.update({
      where: { id },
      data: {
        status: nextStatus,
        adminNotes: notes,
        invitedAt:
          nextStatus === 'INVITED'
            ? existing.invitedAt || new Date()
            : nextStatus === 'PENDING'
              ? null
              : existing.invitedAt,
      },
    });

    await this.prisma.adminAuditLog.create({
      data: {
        actorUserId,
        entityType: 'USER',
        entityId: id,
        action: 'play_early_access_updated',
        metadataJson: {
          email: updated.email,
          status: updated.status,
        },
      },
    });

    return updated;
  }
}
