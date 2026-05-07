import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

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
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    await this.prisma.user.delete({ where: { id } });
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
}
