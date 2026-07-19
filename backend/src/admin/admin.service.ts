import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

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

  async listUsers() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        role: true,
        fullName: true,
        email: true,
        phone: true,
        isActive: true,
        isBanned: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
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

    await this.prisma.$transaction(async (tx) => {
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

      // This relation is optional but restrictive; clear ownership before user delete.
      await tx.profile.updateMany({
        where: { candidateUserId: id },
        data: { candidateUserId: null },
      });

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
      data: { isBanned: true, isActive: false },
      select: { id: true, isBanned: true, isActive: true },
    });
  }

  async unbanUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return this.prisma.user.update({
      where: { id },
      data: { isBanned: false, isActive: true },
      select: { id: true, isBanned: true, isActive: true },
    });
  }

  async flagUser(id: string) {
    // Flag is a soft marker — kept in isActive for now
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return this.prisma.user.update({
      where: { id },
      data: { isActive: false },
      select: { id: true, isActive: true },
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
    await this.prisma.profile.delete({ where: { id } });
    return { message: 'Profile deleted successfully' };
  }

  async getAuditLogs() {
    return this.prisma.adminAuditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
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
  }

  async getProfileReports() {
    const reports = await this.prisma.profileReport.findMany({
      where: { isResolved: false },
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

  async resolveProfileReport(reportId: string, actorUserId: string) {
    const report = await this.prisma.profileReport.findUnique({ where: { id: reportId } });
    if (!report) {
      throw new NotFoundException('Profile report not found');
    }

    await this.prisma.$transaction([
      this.prisma.profileReport.update({
        where: { id: reportId },
        data: {
          isResolved: true,
          resolvedAt: new Date(),
          resolvedByUserId: actorUserId,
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
      take: 100,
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
    for (const event of events) {
      if (!event.message || !event.messageId) {
        continue;
      }

      const context = await this.prisma.chatMessage.findMany({
        where: { conversationId: event.conversationId },
        orderBy: { sentAt: 'asc' },
      });

      const index = context.findIndex((item) => item.id === event.messageId);
      const surrounding = context
        .slice(Math.max(0, index - 2), index + 3)
        .map((item) => ({
          id: item.id,
          senderUserId: item.senderUserId,
          previewText: item.previewText,
          sentAt: item.sentAt,
          moderationState: item.moderationState,
        }));

      output.push({
        eventId: event.id,
        conversationId: event.conversationId,
        reasonCode: event.reasonCode,
        eventType: event.eventType,
        createdAt: event.createdAt,
        sender: {
          userId: event.message.senderUser.id,
          name:
            event.message.senderUser.candidateProfile?.candidateFullName ||
            event.message.senderUser.fullName ||
            'Candidate',
        },
        flaggedMessage: {
          id: event.message.id,
          previewText: event.message.previewText,
          sentAt: event.message.sentAt,
        },
        surroundingContext: surrounding,
      });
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

  /** Super-admin god view: all community referrals with attribution */
  async listAllCommunityReferrals(params?: { search?: string; limit?: number }) {
    const limit = Math.min(params?.limit || 100, 500);
    const search = params?.search?.trim();

    const users = await this.prisma.user.findMany({
      where: {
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
      },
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
      take: limit,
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
      total: users.length,
    };
  }
}
