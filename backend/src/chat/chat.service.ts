import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  AdminAuditEntityType,
  ChatMessageType,
  ChatModerationEventType,
  ChatModerationState,
  InteractionType,
  NotificationType,
} from '@prisma/client';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { Server } from 'socket.io';
import { NotificationsGateway } from '../notifications/notifications.gateway';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { ChatCryptoService } from './chat-crypto.service';
import { SendChatMessageDto } from './dto/send-chat-message.dto';

const IMAGE_PREFIX = 'image/';
const SAFE_ATTACHMENT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export type UploadedChatFile = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
};

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);
  private readonly onlineUsers = new Map<string, Set<string>>();
  private readonly activeConversationByUser = new Map<string, string>();
  private readonly storageRoot = join(process.cwd(), 'storage', 'chat');

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly chatCryptoService: ChatCryptoService,
    private readonly notificationsGateway: NotificationsGateway,
  ) {
    if (!existsSync(this.storageRoot)) {
      mkdirSync(this.storageRoot, { recursive: true });
    }
  }

  registerSocket(userId: string, socketId: string) {
    const sockets = this.onlineUsers.get(userId) ?? new Set<string>();
    sockets.add(socketId);
    this.onlineUsers.set(userId, sockets);
  }

  handleDisconnect(userId: string, socketId?: string): void {
    if (!userId) {
      return;
    }

    const sockets = this.onlineUsers.get(userId);
    if (!sockets) {
      return;
    }

    if (socketId) {
      sockets.delete(socketId);
    }

    if (sockets.size === 0) {
      this.onlineUsers.delete(userId);
      this.activeConversationByUser.delete(userId);
      return;
    }

    this.onlineUsers.set(userId, sockets);
  }

  setActiveConversation(userId: string, conversationId: string | null) {
    if (!conversationId) {
      this.activeConversationByUser.delete(userId);
      return;
    }

    this.activeConversationByUser.set(userId, conversationId);
  }

  isUserOnline(userId: string) {
    return this.onlineUsers.has(userId);
  }

  async recordDisconnectActivity(userId: string) {
    await this.touchUserLastSeen(userId);
  }

  async broadcastPresence(server: Server, userId: string, online: boolean) {
    const peerUserIds = await this.getPeerUserIds(userId);
    if (peerUserIds.length === 0) {
      return;
    }

    const settings = await this.prisma.userSettings.findUnique({
      where: { userId },
      select: { showOnlineStatus: true },
    });

    const visibleOnline = settings?.showOnlineStatus !== false && online;
    const lastSeenAt = visibleOnline ? null : new Date().toISOString();
    for (const peerUserId of peerUserIds) {
      server.to(`user:${peerUserId}`).emit('chat:presence', {
        userId,
        online: visibleOnline,
        lastSeenAt,
      });
    }
  }

  async getPeerPresenceSnapshot(userId: string): Promise<Array<{ userId: string; online: boolean; lastSeenAt: string | null }>> {
    const peerUserIds = await this.getPeerUserIds(userId);
    if (peerUserIds.length === 0) {
      return [];
    }

    const peerSettings = await this.prisma.userSettings.findMany({
      where: { userId: { in: peerUserIds } },
      select: {
        userId: true,
        showOnlineStatus: true,
      },
    });
    const settingsByUserId = new Map(
      peerSettings.map((item) => [item.userId, item.showOnlineStatus !== false]),
    );
    const peers = await this.prisma.user.findMany({
      where: { id: { in: peerUserIds } },
      select: {
        id: true,
        lastSeenAt: true,
      },
    });
    const lastSeenByUserId = new Map(
      peers.map((peer) => [peer.id, peer.lastSeenAt ? peer.lastSeenAt.toISOString() : null]),
    );

    return peerUserIds.map((peerUserId) => ({
      userId: peerUserId,
      online: (settingsByUserId.get(peerUserId) ?? true) && this.isUserOnline(peerUserId),
      lastSeenAt: settingsByUserId.get(peerUserId) ?? true ? (lastSeenByUserId.get(peerUserId) ?? null) : null,
    }));
  }

  async listConversations(userId: string) {
    await this.touchUserLastSeen(userId);

    const conversations = await this.prisma.chatConversation.findMany({
      where: {
        OR: [{ participantAUserId: userId }, { participantBUserId: userId }],
      },
      orderBy: [{ lastMessageAt: 'desc' }, { updatedAt: 'desc' }],
      include: {
        participantAUser: {
          select: {
            id: true,
            fullName: true,
            lastSeenAt: true,
            settings: { select: { showOnlineStatus: true, readReceipts: true } },
            candidateProfile: {
              select: {
                id: true,
                candidateFullName: true,
                photos: {
                  orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
                  take: 1,
                  select: { url: true },
                },
              },
            },
          },
        },
        participantBUser: {
          select: {
            id: true,
            fullName: true,
            lastSeenAt: true,
            settings: { select: { showOnlineStatus: true, readReceipts: true } },
            candidateProfile: {
              select: {
                id: true,
                candidateFullName: true,
                photos: {
                  orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
                  take: 1,
                  select: { url: true },
                },
              },
            },
          },
        },
        participantStates: true,
        lastMessage: {
          select: {
            id: true,
            senderUserId: true,
            previewText: true,
            sentAt: true,
            readAt: true,
            attachments: { select: { id: true } },
          },
        },
      },
    });

    return conversations.map((conversation) => {
      const otherUser = conversation.participantAUserId === userId
        ? conversation.participantBUser
        : conversation.participantAUser;
      const myState = conversation.participantStates.find((item) => item.userId === userId);
      const otherReadReceiptsEnabled = otherUser.settings?.readReceipts !== false;
      const otherOnline =
        otherUser.settings?.showOnlineStatus !== false &&
        this.onlineUsers.has(otherUser.id);
      const visibleReadAt = conversation.lastMessage?.senderUserId === userId && !otherReadReceiptsEnabled
        ? null
        : conversation.lastMessage?.readAt;

      return {
        id: conversation.id,
        status: conversation.status,
        otherUser: {
          userId: otherUser.id,
          profileId: otherUser.candidateProfile?.id || null,
          name:
            otherUser.candidateProfile?.candidateFullName ||
            otherUser.fullName ||
            'Candidate',
          photo: otherUser.candidateProfile?.photos?.[0]?.url || null,
          online: otherOnline,
          lastSeenAt:
            otherUser.settings?.showOnlineStatus !== false
              ? otherOnline
                ? null
                : otherUser.lastSeenAt
              : null,
          showLastSeen: otherUser.settings?.showOnlineStatus !== false,
          readReceiptsEnabled: otherReadReceiptsEnabled,
        },
        unreadCount: myState?.unreadCount || 0,
        lastMessage: conversation.lastMessage
          ? {
              id: conversation.lastMessage.id,
              senderUserId: conversation.lastMessage.senderUserId,
              preview:
                conversation.lastMessage.previewText ||
                (conversation.lastMessage.attachments.length ? 'Attachment' : ''),
              sentAt: conversation.lastMessage.sentAt,
              readAt: visibleReadAt,
            }
          : null,
      };
    });
  }

  async listMessages(userId: string, conversationId: string) {
    const conversation = await this.assertConversationMember(userId, conversationId);
    await this.touchUserLastSeen(userId);

    const otherUserId = this.otherParticipantId(conversation, userId);
    const otherSettings = await this.prisma.userSettings.findUnique({
      where: { userId: otherUserId },
      select: { readReceipts: true },
    });
    const otherReadReceiptsEnabled = otherSettings?.readReceipts !== false;

    const messages = await this.prisma.chatMessage.findMany({
      where: { conversationId },
      orderBy: { sentAt: 'asc' },
      include: {
        attachments: true,
      },
    });

    return {
      items: messages.map((message) => ({
        id: message.id,
        conversationId: message.conversationId,
        senderUserId: message.senderUserId,
        content:
          message.deletedAt || message.moderationState === ChatModerationState.HIDDEN
            ? ''
            : this.safeDecryptMessage(message),
        previewText: message.previewText,
        messageType: message.messageType,
        moderationState: message.moderationState,
        flaggedReason: message.flaggedReason,
        sentAt: message.sentAt,
        deliveredAt: message.deliveredAt,
        readAt: message.senderUserId === userId && !otherReadReceiptsEnabled ? null : message.readAt,
        attachments: message.attachments.map((attachment) => ({
          id: attachment.id,
          fileName: attachment.originalFileName,
          mimeType: attachment.mimeType,
          byteSize: attachment.byteSize,
          width: attachment.width,
          height: attachment.height,
          url: `/chat/attachments/${attachment.id}/file`,
          watermarkRequired: attachment.watermarkRequired,
        })),
      })),
    };
  }

  async ensureConversationWithProfile(userId: string, profileId: string) {
    const { conversation, otherProfile } = await this.getOrCreateConversationForProfile(userId, profileId);

    return {
      id: conversation.id,
      status: conversation.status,
      profileId: otherProfile.id,
    };
  }

  async markConversationRead(server: Server, userId: string, conversationId: string) {
    await this.assertConversationMember(userId, conversationId);
    await this.touchUserLastSeen(userId);

    const mySettings = await this.prisma.userSettings.findUnique({
      where: { userId },
      select: { readReceipts: true },
    });
    const readReceiptsEnabled = mySettings?.readReceipts !== false;

    const latestMessage = await this.prisma.chatMessage.findFirst({
      where: { conversationId },
      orderBy: { sentAt: 'desc' },
      select: { id: true },
    });

    const ops: any[] = [
      this.prisma.chatParticipantState.updateMany({
        where: { conversationId, userId },
        data: {
          unreadCount: 0,
          lastReadMessageId: latestMessage?.id,
        },
      }),
      this.prisma.notification.updateMany({
        where: {
          userId,
          conversationId,
          type: NotificationType.CHAT_MESSAGE,
          readAt: null,
        },
        data: { readAt: new Date() },
      }),
    ];

    const readAtTime = new Date();
    if (readReceiptsEnabled) {
      ops.push(
        this.prisma.chatMessage.updateMany({
          where: {
            conversationId,
            senderUserId: { not: userId },
            readAt: null,
          },
          data: { readAt: readAtTime },
        }),
      );
    }

    await this.prisma.$transaction(ops);

    if (readReceiptsEnabled) {
      server.to(`conversation:${conversationId}`).emit('chat:read', {
        conversationId,
        userId,
        readAt: readAtTime.toISOString(),
      });
    }

    return { success: true };
  }

  async sendMessageToProfile(
    server: Server,
    fromUserId: string,
    dto: SendChatMessageDto,
    files: Array<UploadedChatFile> = [],
  ) {
    await this.touchUserLastSeen(fromUserId);

    const content = dto.content?.trim() || '';
    if (!content && files.length === 0) {
      throw new BadRequestException('Message content or an attachment is required');
    }

    await this.assertMessagingRateLimit(fromUserId, dto.toProfileId);

    const { conversation, otherProfile, senderProfile } = await this.getOrCreateConversationForProfile(
      fromUserId,
      dto.toProfileId,
    );

    const moderation = await this.evaluateModeration(fromUserId, content, files);
    const encrypted = this.chatCryptoService.encrypt(content || '[attachment]');
    const previewText = content
      ? content.slice(0, 120)
      : files.length === 1
        ? files[0].originalname
        : `${files.length} attachments`;

    const now = new Date();
    const result = await this.prisma.$transaction(async (tx) => {
      const message = await tx.chatMessage.create({
        data: {
          conversationId: conversation.id,
          senderUserId: fromUserId,
          messageType: this.resolveMessageType(content, files),
          ciphertext: encrypted.ciphertext,
          iv: encrypted.iv,
          authTag: encrypted.authTag,
          keyVersion: encrypted.keyVersion,
          previewText,
          moderationState: moderation.state,
          flaggedReason: moderation.reason,
          sentAt: now,
          deliveredAt: moderation.state === ChatModerationState.HIDDEN ? null : now,
        },
      });

      if (files.length > 0) {
        await Promise.all(files.map((file) => this.storeAttachment(tx, message.id, file)));
      }

      await tx.chatConversation.update({
        where: { id: conversation.id },
        data: {
          lastMessageAt: now,
          lastMessageId: message.id,
        },
      });

      await tx.chatParticipantState.updateMany({
        where: { conversationId: conversation.id, userId: fromUserId },
        data: {
          lastReadMessageId: message.id,
          unreadCount: 0,
        },
      });

      const recipientUserId = this.otherParticipantId(conversation, fromUserId);
      await tx.chatParticipantState.updateMany({
        where: { conversationId: conversation.id, userId: recipientUserId },
        data: {
          unreadCount: { increment: moderation.state === ChatModerationState.HIDDEN ? 0 : 1 },
        },
      });

      if (moderation.state !== ChatModerationState.CLEAN) {
        await tx.chatModerationEvent.create({
          data: {
            conversationId: conversation.id,
            messageId: message.id,
            actorUserId: fromUserId,
            eventType: ChatModerationEventType.AUTO_FLAGGED,
            reasonCode: moderation.reason,
            metadataJson: {
              attachmentCount: files.length,
              previewText,
            },
          },
        });

        await tx.adminAuditLog.create({
          data: {
            actorUserId: null,
            entityType: AdminAuditEntityType.CHAT_MESSAGE,
            entityId: message.id,
            action: 'auto_moderation_flag',
            afterJson: {
              conversationId: conversation.id,
              senderUserId: fromUserId,
              moderationState: moderation.state,
              reason: moderation.reason,
            },
          },
        });
      }

      return tx.chatMessage.findUniqueOrThrow({
        where: { id: message.id },
        include: { attachments: true },
      });
    });

    const recipientUserId = this.otherParticipantId(conversation, fromUserId);
    const payload = this.toRealtimeMessagePayload(result);

    if (moderation.state !== ChatModerationState.HIDDEN) {
      server.to(`conversation:${conversation.id}`).emit('chat:message', payload);
      server.to(`user:${recipientUserId}`).emit('chat:message', payload);

      if (this.activeConversationByUser.get(recipientUserId) !== conversation.id) {
        try {
          await this.notificationsService.createChatMessageNotification({
            recipientUserId,
            senderProfileId: senderProfile.id,
            senderProfileName: senderProfile.candidateFullName,
            conversationId: conversation.id,
            messageId: result.id,
            previewText,
          });
        } catch (err) {
          // Notification failure must not break message delivery
        }

        this.notificationsGateway.server
          ?.to(`user:${recipientUserId}`)
          .emit('notification:new', {
            type: 'CHAT_MESSAGE',
            conversationId: conversation.id,
            previewText,
          });
      }
    }

    return {
      message: payload,
      conversationId: conversation.id,
      blockedByModeration: moderation.state === ChatModerationState.HIDDEN,
      recipientProfileId: otherProfile.id,
    };
  }

  async flagMessage(userId: string, messageId: string, reason: string) {
    const message = await this.prisma.chatMessage.findUnique({
      where: { id: messageId },
      include: { conversation: true },
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    await this.assertConversationMember(userId, message.conversationId);

    await this.prisma.$transaction([
      this.prisma.chatMessage.update({
        where: { id: messageId },
        data: {
          moderationState: ChatModerationState.FLAGGED,
          flaggedReason: reason,
        },
      }),
      this.prisma.chatModerationEvent.create({
        data: {
          conversationId: message.conversationId,
          messageId,
          actorUserId: userId,
          eventType: ChatModerationEventType.USER_FLAGGED,
          reasonCode: reason,
        },
      }),
      this.prisma.adminAuditLog.create({
        data: {
          actorUserId: userId,
          entityType: AdminAuditEntityType.CHAT_MESSAGE,
          entityId: messageId,
          action: 'user_flagged_message',
          afterJson: {
            conversationId: message.conversationId,
            reason,
          },
        },
      }),
    ]);

    return { success: true };
  }

  async getAttachmentFile(userId: string, attachmentId: string) {
    const attachment = await this.prisma.chatMessageAttachment.findUnique({
      where: { id: attachmentId },
      include: {
        message: {
          select: { conversationId: true },
        },
      },
    });

    if (!attachment) {
      throw new NotFoundException('Attachment not found');
    }

    await this.assertConversationMember(userId, attachment.message.conversationId);

    return {
      absolutePath: join(this.storageRoot, attachment.storageKey),
      mimeType: attachment.mimeType,
      byteSize: attachment.byteSize,
      watermarkRequired: attachment.watermarkRequired,
    };
  }

  async getFlaggedMessagesForAdmin(limit = 50) {
    const events = await this.prisma.chatModerationEvent.findMany({
      where: {
        eventType: { in: [ChatModerationEventType.USER_FLAGGED, ChatModerationEventType.AUTO_FLAGGED] },
      },
      orderBy: { createdAt: 'desc' },
      take: Math.min(Math.max(limit, 1), 100),
      include: {
        message: {
          include: {
            senderUser: {
              select: {
                id: true,
                fullName: true,
                candidateProfile: { select: { candidateFullName: true } },
              },
            },
          },
        },
      },
    });

    const items = [];
    for (const event of events) {
      if (!event.message) {
        continue;
      }

      const context = await this.prisma.chatMessage.findMany({
        where: { conversationId: event.conversationId },
        orderBy: { sentAt: 'asc' },
      });

      const flaggedIndex = context.findIndex((item) => item.id === event.messageId);
      items.push({
        eventId: event.id,
        conversationId: event.conversationId,
        messageId: event.messageId,
        eventType: event.eventType,
        reasonCode: event.reasonCode,
        createdAt: event.createdAt,
        sender: {
          userId: event.message.senderUser.id,
          name:
            event.message.senderUser.candidateProfile?.candidateFullName ||
            event.message.senderUser.fullName ||
            'Candidate',
        },
        flaggedMessage: {
          previewText: event.message.previewText,
          sentAt: event.message.sentAt,
        },
        surroundingContext: context
          .slice(Math.max(0, flaggedIndex - 2), flaggedIndex + 3)
          .map((item) => ({
            id: item.id,
            senderUserId: item.senderUserId,
            previewText: item.previewText,
            sentAt: item.sentAt,
            moderationState: item.moderationState,
          })),
      });
    }

    return items;
  }

  private async getOrCreateConversationForProfile(userId: string, profileId: string) {
    const senderProfile = await this.prisma.profile.findFirst({
      where: { candidateUserId: userId },
      include: {
        photos: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
          take: 1,
          select: { url: true },
        },
      },
    });

    if (!senderProfile) {
      throw new ForbiddenException('Only claimed candidate accounts can access chat');
    }

    const otherProfile = await this.prisma.profile.findUnique({
      where: { id: profileId },
      include: {
        photos: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
          take: 1,
          select: { url: true },
        },
      },
    });

    if (!otherProfile || !otherProfile.candidateUserId) {
      throw new NotFoundException('Candidate profile not available for chat');
    }

    if (otherProfile.candidateUserId === userId) {
      throw new BadRequestException('You cannot message your own profile');
    }

    const [hasMutualAccess, isBlocked] = await Promise.all([
      this.hasMutualInterestAccepted(userId, senderProfile.id, otherProfile.id, otherProfile.candidateUserId),
      this.hasBlockRelationship(userId, senderProfile.id, otherProfile.id, otherProfile.candidateUserId),
    ]);

    if (!hasMutualAccess) {
      throw new ForbiddenException('Chat unlocks only after mutual interest acceptance');
    }

    if (isBlocked) {
      throw new ForbiddenException('Chat is unavailable because one of the profiles is blocked');
    }

    const [participantAUserId, participantBUserId] = [userId, otherProfile.candidateUserId].sort();

    const conversation = await this.prisma.chatConversation.upsert({
      where: {
        participantAUserId_participantBUserId: {
          participantAUserId,
          participantBUserId,
        },
      },
      create: {
        participantAUserId,
        participantBUserId,
        participantStates: {
          create: [
            { userId: participantAUserId },
            { userId: participantBUserId },
          ],
        },
      },
      update: {},
    });

    return { conversation, otherProfile, senderProfile };
  }

  private async assertMessagingRateLimit(userId: string, profileId: string) {
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000);
    const recentMessages = await this.prisma.chatMessage.count({
      where: {
        senderUserId: userId,
        sentAt: { gte: oneMinuteAgo },
      },
    });

    if (recentMessages >= 12) {
      await this.prisma.chatAbuseSignal.create({
        data: {
          userId,
          signalType: 'message_rate_limit',
          score: 80,
          windowStart: oneMinuteAgo,
          windowEnd: new Date(),
          metadataJson: { targetProfileId: profileId },
        },
      });

      throw new BadRequestException('Too many messages sent in a short time. Please slow down.');
    }
  }

  private async evaluateModeration(
    userId: string,
    content: string,
    files: Array<UploadedChatFile>,
  ) {
    const normalized = content.toLowerCase();
    const suspiciousPatterns = [
      /https?:\/\//i,
      /wa\.me/i,
      /whatsapp/i,
      /telegram/i,
      /\b\d{10}\b/,
      /@\w+\./,
    ];

    const hasUnsafeType = files.some((file) => !SAFE_ATTACHMENT_TYPES.includes(file.mimetype));
    if (hasUnsafeType) {
      throw new BadRequestException('Only JPEG, PNG, WEBP, PDF and Word documents are supported');
    }

    const repeatedPreview = content.slice(0, 120);
    const repeatedCount = repeatedPreview
      ? await this.prisma.chatMessage.count({
          where: {
            senderUserId: userId,
            previewText: repeatedPreview,
            sentAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
          },
        })
      : 0;

    if (suspiciousPatterns.some((pattern) => pattern.test(normalized)) || repeatedCount >= 3) {
      return {
        state: ChatModerationState.HIDDEN,
        reason: 'contact_or_spam_risk',
      };
    }

    return {
      state: ChatModerationState.CLEAN,
      reason: null,
    };
  }

  private async storeAttachment(tx: any, messageId: string, file: UploadedChatFile) {
    const dateFolder = new Date().toISOString().slice(0, 10);
    const fileName = `${randomUUID()}-${file.originalname.replace(/[^a-zA-Z0-9_.-]/g, '_')}`;
    const relativePath = join(dateFolder, fileName);
    const absoluteDir = join(this.storageRoot, dateFolder);
    if (!existsSync(absoluteDir)) {
      mkdirSync(absoluteDir, { recursive: true });
    }

    writeFileSync(join(this.storageRoot, relativePath), file.buffer);

    await tx.chatMessageAttachment.create({
      data: {
        messageId,
        storageKey: relativePath,
        originalFileName: file.originalname,
        mimeType: file.mimetype,
        byteSize: file.size,
        watermarkRequired: true,
      },
    });
  }

  private resolveMessageType(content: string, files: Array<UploadedChatFile>) {
    if (files.length === 0) {
      return ChatMessageType.TEXT;
    }

    if (files.every((file) => file.mimetype.startsWith(IMAGE_PREFIX)) && !content) {
      return ChatMessageType.IMAGE;
    }

    return ChatMessageType.DOCUMENT;
  }

  private async hasMutualInterestAccepted(
    senderUserId: string,
    senderProfileId: string,
    targetProfileId: string,
    targetUserId: string,
  ) {
    const [outgoingInterest, incomingInterest] = await Promise.all([
      this.prisma.profileInteraction.count({
        where: {
          actorUserId: senderUserId,
          targetProfileId,
          type: InteractionType.INTEREST,
        },
      }),
      this.prisma.profileInteraction.count({
        where: {
          actorUserId: targetUserId,
          targetProfileId: senderProfileId,
          type: InteractionType.INTEREST,
        },
      }),
    ]);

    return outgoingInterest > 0 && incomingInterest > 0;
  }

  private async hasBlockRelationship(
    senderUserId: string,
    senderProfileId: string,
    targetProfileId: string,
    targetUserId: string,
  ) {
    const [mine, theirs] = await Promise.all([
      this.prisma.profileBlock.findUnique({
        where: {
          blockerUserId_blockedProfileId: {
            blockerUserId: senderUserId,
            blockedProfileId: targetProfileId,
          },
        },
      }),
      this.prisma.profileBlock.findUnique({
        where: {
          blockerUserId_blockedProfileId: {
            blockerUserId: targetUserId,
            blockedProfileId: senderProfileId,
          },
        },
      }),
    ]);

    return Boolean(mine || theirs);
  }

  private async assertConversationMember(userId: string, conversationId: string) {
    const conversation = await this.prisma.chatConversation.findFirst({
      where: {
        id: conversationId,
        OR: [{ participantAUserId: userId }, { participantBUserId: userId }],
      },
      select: {
        id: true,
        participantAUserId: true,
        participantBUserId: true,
      },
    });

    if (!conversation) {
      throw new ForbiddenException('Conversation not found or inaccessible');
    }

    return conversation;
  }

  private otherParticipantId(
    conversation: { participantAUserId: string; participantBUserId: string },
    currentUserId: string,
  ) {
    return conversation.participantAUserId === currentUserId
      ? conversation.participantBUserId
      : conversation.participantAUserId;
  }

  private async touchUserLastSeen(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { lastSeenAt: new Date() },
      select: { id: true },
    });
  }

  private toRealtimeMessagePayload(message: any) {
    return {
      id: message.id,
      conversationId: message.conversationId,
      senderUserId: message.senderUserId,
      messageType: message.messageType,
      content: this.safeDecryptMessage(message),
      previewText: message.previewText,
      sentAt: message.sentAt,
      deliveredAt: message.deliveredAt,
      readAt: message.readAt,
      moderationState: message.moderationState,
      attachments: message.attachments.map((attachment: any) => ({
        id: attachment.id,
        fileName: attachment.originalFileName,
        mimeType: attachment.mimeType,
        byteSize: attachment.byteSize,
        width: attachment.width,
        height: attachment.height,
        url: `/chat/attachments/${attachment.id}/file`,
        watermarkRequired: attachment.watermarkRequired,
      })),
    };
  }

  private safeDecryptMessage(message: {
    id?: string;
    ciphertext: string;
    iv: string;
    authTag: string;
  }): string {
    try {
      return this.chatCryptoService.decrypt(message);
    } catch (error) {
      this.logger.warn(
        `Failed to decrypt chat message ${message?.id || 'unknown'}; returning empty content`,
      );
      return '';
    }
  }

  private async getPeerUserIds(userId: string): Promise<string[]> {
    const conversations = await this.prisma.chatConversation.findMany({
      where: {
        OR: [{ participantAUserId: userId }, { participantBUserId: userId }],
      },
      select: {
        participantAUserId: true,
        participantBUserId: true,
      },
    });

    const peerIds = new Set<string>();
    for (const conversation of conversations) {
      const peerId = conversation.participantAUserId === userId
        ? conversation.participantBUserId
        : conversation.participantAUserId;
      if (peerId) {
        peerIds.add(peerId);
      }
    }

    return Array.from(peerIds);
  }
}
