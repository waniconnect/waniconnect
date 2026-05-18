import { Injectable, NotFoundException } from '@nestjs/common';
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
}
