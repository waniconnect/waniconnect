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
  Role,
} from '../prisma/client';
import { createHash, randomUUID } from 'crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { Server } from 'socket.io';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { ChatCryptoService } from './chat-crypto.service';
import { SendChatMessageDto } from './dto/send-chat-message.dto';
import {
  DIRECT_FIRST_MESSAGE_MAX_LENGTH,
  SendFirstMessageDto,
} from './dto/send-first-message.dto';
import { chatContactVerificationMessage } from './chat-access.guard';
import {
  CHAT_IDENTITY_SEND_BLOCKED_CODE,
  buildChatIdentityReminder,
  getAccountAgeDays,
  getChatIdentityPhase,
  isChatIdentityUnlocked,
} from './chat-identity-gate';
import {
  profileCardVerificationSelect,
  resolveProfileCardVerified,
} from '../profile/profile-verified.util';
import { assertPhotoInterestQuota } from '../interactions/photo-interest-quota';
import {
  formatCreatorChatDisplayName,
  resolveCreatorChatRelation,
} from './creator-chat.util';

const IMAGE_PREFIX = 'image/';
const SAFE_ATTACHMENT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const DELETE_FOR_EVERYONE_WINDOW_MS = 15 * 60 * 1000;
/** Max upload size per chat attachment (bytes). */
const MAX_CHAT_ATTACHMENT_BYTES = 10 * 1024 * 1024;
/** Opaque labels stored in DB only — member APIs decrypt plaintext for list/thread previews. */
const SAFE_PREVIEW_MESSAGE = 'Message';
const SAFE_PREVIEW_PHOTO = 'Photo';
const SAFE_PREVIEW_DOCUMENT = 'Document';
const SAFE_PREVIEW_DELETED = 'This message was deleted';

function sniffAttachmentMime(buffer: Buffer): string | null {
  if (!buffer || buffer.length < 4) {
    return null;
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buffer[0] === 0x89
    && buffer[1] === 0x50
    && buffer[2] === 0x4e
    && buffer[3] === 0x47
  ) {
    return 'image/png';
  }
  if (
    buffer.length >= 12
    && buffer.toString('ascii', 0, 4) === 'RIFF'
    && buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }
  if (buffer.toString('ascii', 0, 4) === '%PDF') {
    return 'application/pdf';
  }
  if (
    buffer[0] === 0xd0
    && buffer[1] === 0xcf
    && buffer[2] === 0x11
    && buffer[3] === 0xe0
  ) {
    return 'application/msword';
  }
  if (buffer[0] === 0x50 && buffer[1] === 0x4b) {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  }
  return null;
}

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

  async setActiveConversation(userId: string, conversationId: string | null) {
    if (!conversationId) {
      this.activeConversationByUser.delete(userId);
      return;
    }

    await this.assertConversationMember(userId, conversationId);
    this.activeConversationByUser.set(userId, conversationId);
  }

  /** Re-check ban/active on long-lived sockets (e.g. chat:activate). */
  async assertChatSessionActive(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { isActive: true, isBanned: true },
    });
    if (!user || !user.isActive || user.isBanned) {
      throw new ForbiddenException('Session invalid');
    }
  }

  getSocketIds(userId: string): string[] {
    return Array.from(this.onlineUsers.get(userId) || []);
  }

  isUserOnline(userId: string) {
    return this.onlineUsers.has(userId);
  }

  private isUserViewingConversation(userId: string, conversationId: string) {
    return this.activeConversationByUser.get(userId) === conversationId;
  }

  private async userAllowsReadReceipts(userId: string): Promise<boolean> {
    const settings = await this.prisma.userSettings.findUnique({
      where: { userId },
      select: { readReceipts: true },
    });
    return settings?.readReceipts !== false;
  }

  /** Instant ticks when the recipient is online / already in the thread. */
  private async resolveLiveReceiptTimes(
    recipientUserId: string,
    conversationId: string,
    hidden: boolean,
  ): Promise<{ deliveredAt: Date | null; readAt: Date | null }> {
    if (hidden) {
      return { deliveredAt: null, readAt: null };
    }
    const viewing = this.isUserViewingConversation(recipientUserId, conversationId);
    const online = this.isUserOnline(recipientUserId);
    if (!online && !viewing) {
      return { deliveredAt: null, readAt: null };
    }
    const now = new Date();
    if (!viewing) {
      return { deliveredAt: now, readAt: null };
    }
    const recipientAllows = await this.userAllowsReadReceipts(recipientUserId);
    return {
      deliveredAt: now,
      readAt: recipientAllows ? now : null,
    };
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
    // When activity status is private, never broadcast online or last-seen timestamps.
    const lastSeenAt = settings?.showOnlineStatus === false
      ? null
      : (visibleOnline ? null : new Date().toISOString());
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

    const mySettings = await this.prisma.userSettings.findUnique({
      where: { userId },
      select: { readReceipts: true },
    });
    const myReadReceiptsEnabled = mySettings?.readReceipts !== false;

    const conversations = await this.prisma.chatConversation.findMany({
      where: {
        OR: [{ participantAUserId: userId }, { participantBUserId: userId }],
        participantStates: {
          some: {
            userId,
            hiddenAt: null,
          },
        },
      },
      orderBy: [{ lastMessageAt: 'desc' }, { updatedAt: 'desc' }],
      include: {
        participantAUser: {
          select: {
            id: true,
            fullName: true,
            role: true,
            lastSeenAt: true,
            phoneVerified: true,
            emailVerified: true,
            settings: { select: { showOnlineStatus: true, readReceipts: true } },
            candidateProfile: {
              select: {
                id: true,
                candidateFullName: true,
                currentCity: true,
                height: true,
                occupation: true,
                photos: {
                  orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
                  take: 1,
                  select: { url: true },
                },
                ...profileCardVerificationSelect(),
              },
            },
            createdProfiles: {
              orderBy: { createdAt: 'desc' },
              take: 1,
              select: {
                id: true,
                candidateFullName: true,
                creatorRelation: true,
                profileFor: true,
                profileForOther: true,
                currentCity: true,
                height: true,
                occupation: true,
                photos: {
                  orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
                  take: 1,
                  select: { url: true },
                },
                ...profileCardVerificationSelect(),
              },
            },
          },
        },
        participantBUser: {
          select: {
            id: true,
            fullName: true,
            role: true,
            lastSeenAt: true,
            phoneVerified: true,
            emailVerified: true,
            settings: { select: { showOnlineStatus: true, readReceipts: true } },
            candidateProfile: {
              select: {
                id: true,
                candidateFullName: true,
                currentCity: true,
                height: true,
                occupation: true,
                photos: {
                  orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
                  take: 1,
                  select: { url: true },
                },
                ...profileCardVerificationSelect(),
              },
            },
            createdProfiles: {
              orderBy: { createdAt: 'desc' },
              take: 1,
              select: {
                id: true,
                candidateFullName: true,
                creatorRelation: true,
                profileFor: true,
                profileForOther: true,
                currentCity: true,
                height: true,
                occupation: true,
                photos: {
                  orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
                  take: 1,
                  select: { url: true },
                },
                ...profileCardVerificationSelect(),
              },
            },
          },
        },
        participantStates: {
          select: {
            id: true,
            conversationId: true,
            userId: true,
            lastReadMessageId: true,
            unreadCount: true,
            mutedUntil: true,
            archivedAt: true,
            hiddenAt: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        lastMessage: {
          select: {
            id: true,
            conversationId: true,
            senderUserId: true,
            messageType: true,
            deletedAt: true,
            previewText: true,
            ciphertext: true,
            iv: true,
            authTag: true,
            keyVersion: true,
            sentAt: true,
            deliveredAt: true,
            readAt: true,
            attachments: { select: { id: true, mimeType: true } },
            userStates: {
              where: { userId },
              select: { deletedForMeAt: true },
              take: 1,
            },
          },
        },
      },
    });

    const viewer = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    const viewerIsCreator = viewer?.role === Role.CREATOR;

    const myProfile = viewerIsCreator
      ? await this.prisma.profile.findFirst({
          where: { createdByUserId: userId },
          orderBy: { createdAt: 'desc' },
          select: { id: true },
        })
      : await this.prisma.profile.findFirst({
          where: { candidateUserId: userId },
          select: { id: true },
        });

    const otherProfileIds = conversations
      .map((conversation) => {
        const otherUser = conversation.participantAUserId === userId
          ? conversation.participantBUser
          : conversation.participantAUser;
        if (viewerIsCreator) {
          return otherUser.createdProfiles?.[0]?.id || null;
        }
        return otherUser.candidateProfile?.id || null;
      })
      .filter(Boolean) as string[];
    const otherUserIds = conversations.map((conversation) => (
      conversation.participantAUserId === userId
        ? conversation.participantBUserId
        : conversation.participantAUserId
    ));

    const [outgoingInterestRows, incomingInterestRows] = await Promise.all([
      otherProfileIds.length
        ? this.prisma.profileInteraction.findMany({
            where: {
              actorUserId: userId,
              targetProfileId: { in: otherProfileIds },
              type: InteractionType.INTEREST,
            },
            select: { targetProfileId: true },
          })
        : Promise.resolve([]),
      myProfile && otherUserIds.length
        ? this.prisma.profileInteraction.findMany({
            where: {
              actorUserId: { in: otherUserIds },
              targetProfileId: myProfile.id,
              type: InteractionType.INTEREST,
            },
            select: { actorUserId: true },
          })
        : Promise.resolve([]),
    ]);
    const outgoingInterestIds = new Set(outgoingInterestRows.map((row) => row.targetProfileId));
    const incomingInterestUserIds = new Set(incomingInterestRows.map((row) => row.actorUserId));

    return conversations.map((conversation) => {
      const otherUser = conversation.participantAUserId === userId
        ? conversation.participantBUser
        : conversation.participantAUser;
      const myState = conversation.participantStates.find((item) => item.userId === userId);
      const otherReadReceiptsEnabled = otherUser.settings?.readReceipts !== false;
      const otherOnline =
        otherUser.settings?.showOnlineStatus !== false &&
        this.onlineUsers.has(otherUser.id);
      const lastMessageVisible =
        conversation.lastMessage
        && !conversation.lastMessage.userStates?.[0]?.deletedForMeAt
          ? conversation.lastMessage
          : null;
      const visibleReadAt =
        lastMessageVisible?.senderUserId === userId
        && (!myReadReceiptsEnabled || !otherReadReceiptsEnabled)
          ? null
          : lastMessageVisible?.readAt;

      const managedProfile = viewerIsCreator ? otherUser.createdProfiles?.[0] : null;
      const candidateProfile = otherUser.candidateProfile;
      const otherProfileId = viewerIsCreator
        ? (managedProfile?.id || null)
        : (candidateProfile?.id || null);
      const relation = managedProfile
        ? resolveCreatorChatRelation({
            creatorRelation: managedProfile.creatorRelation,
            profileFor: managedProfile.profileFor,
            profileForOther: managedProfile.profileForOther,
          })
        : null;
      const displayName = viewerIsCreator
        ? formatCreatorChatDisplayName(managedProfile?.candidateFullName, relation)
        : (
          candidateProfile?.candidateFullName
          || otherUser.fullName
          || 'Candidate'
        );
      const photo = viewerIsCreator
        ? (managedProfile?.photos?.[0]?.url || null)
        : (candidateProfile?.photos?.[0]?.url || null);
      const verified = resolveProfileCardVerified(
        viewerIsCreator ? managedProfile : candidateProfile,
        otherUser,
      );

      const outgoingInterest = Boolean(otherProfileId && outgoingInterestIds.has(otherProfileId));
      const incomingInterest = incomingInterestUserIds.has(otherUser.id);

      return {
        id: conversation.id,
        status: conversation.status,
        pinned: Boolean(myState?.archivedAt),
        muted: Boolean(myState?.mutedUntil && new Date(myState.mutedUntil).getTime() > Date.now()),
        mutedUntil: myState?.mutedUntil || null,
        chatUnlocked: outgoingInterest && incomingInterest,
        outgoingInterest,
        incomingInterest,
        otherUser: {
          userId: otherUser.id,
          profileId: otherProfileId,
          name: displayName,
          candidateName: viewerIsCreator
            ? (managedProfile?.candidateFullName || null)
            : (candidateProfile?.candidateFullName || null),
          relation: viewerIsCreator ? relation : null,
          photo,
          verified,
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
        lastMessage: lastMessageVisible
          ? {
              id: lastMessageVisible.id,
              senderUserId: lastMessageVisible.senderUserId,
              preview: this.toMemberPreviewText(lastMessageVisible),
              sentAt: lastMessageVisible.sentAt,
              deliveredAt: lastMessageVisible.deliveredAt,
              readAt: visibleReadAt,
            }
          : null,
      };
    }).sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      const aTime = a.lastMessage?.sentAt ? new Date(a.lastMessage.sentAt).getTime() : 0;
      const bTime = b.lastMessage?.sentAt ? new Date(b.lastMessage.sentAt).getTime() : 0;
      return bTime - aTime;
    });
  }

  async listMessages(
    userId: string,
    conversationId: string,
    opts?: { before?: string; limit?: number },
  ) {
    const conversation = await this.assertConversationMember(userId, conversationId);
    await this.touchUserLastSeen(userId);

    const otherUserId =
      conversation.participantAUserId === userId
        ? conversation.participantBUserId
        : conversation.participantAUserId;

    const [mySettings, peerAllowsReadReceipts] = await Promise.all([
      this.prisma.userSettings.findUnique({
        where: { userId },
        select: { readReceipts: true },
      }),
      this.userAllowsReadReceipts(otherUserId),
    ]);
    const myReadReceiptsEnabled = mySettings?.readReceipts !== false;
    const canSeeOwnMessageReadAt = myReadReceiptsEnabled && peerAllowsReadReceipts;

    const limit = Math.min(Math.max(Number(opts?.limit) || 40, 1), 100);
    const beforeRaw = String(opts?.before || '').trim();
    const beforeDate = beforeRaw ? new Date(beforeRaw) : null;
    const beforeOk = beforeDate && !Number.isNaN(beforeDate.getTime());

    const messagesDesc = await this.prisma.chatMessage.findMany({
      where: {
        conversationId,
        ...(beforeOk ? { sentAt: { lt: beforeDate } } : {}),
        userStates: {
          none: {
            userId,
            deletedForMeAt: { not: null },
          },
        },
      },
      orderBy: { sentAt: 'desc' },
      take: limit + 1,
      include: {
        attachments: true,
        replyToMessage: {
          include: {
            attachments: true,
          },
        },
        reactions: true,
      },
    });

    const hasMore = messagesDesc.length > limit;
    const pageDesc = hasMore ? messagesDesc.slice(0, limit) : messagesDesc;
    const messages = pageDesc.slice().reverse();
    const nextCursor = hasMore && messages[0]?.sentAt
      ? new Date(messages[0].sentAt).toISOString()
      : null;

    return {
      items: messages.map((message) =>
        this.toPublicMessagePayload(message, userId, {
          includeReadAt: message.senderUserId !== userId || canSeeOwnMessageReadAt,
        }),
      ),
      hasMore,
      nextCursor,
      myReadReceiptsEnabled,
      peerReadReceiptsEnabled: peerAllowsReadReceipts,
    };
  }

  async ensureConversationWithProfile(userId: string, profileId: string) {
    const { conversation, otherProfile } = await this.getOrCreateConversationForProfile(userId, profileId);
    await this.prisma.chatParticipantState.updateMany({
      where: {
        conversationId: conversation.id,
        userId,
      },
      data: {
        hiddenAt: null,
      },
    });

    return {
      id: conversation.id,
      status: conversation.status,
      profileId: otherProfile.id,
    };
  }

  async markConversationRead(server: Server, userId: string, conversationId: string) {
    const conversation = await this.assertConversationMember(userId, conversationId);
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
      const payload = {
        conversationId,
        userId,
        readAt: readAtTime.toISOString(),
      };
      // Clients join `user:` rooms, not conversation rooms — emit to both members.
      server.to(`conversation:${conversationId}`).emit('chat:read', payload);
      server.to(`user:${conversation.participantAUserId}`).emit('chat:read', payload);
      server.to(`user:${conversation.participantBUserId}`).emit('chat:read', payload);
    }

    return { success: true };
  }

  async markPendingDelivered(server: Server, userId: string) {
    const pending = await this.prisma.chatMessage.findMany({
      where: {
        conversation: {
          participantStates: {
            some: {
              userId,
              hiddenAt: null,
            },
          },
        },
        senderUserId: { not: userId },
        deliveredAt: null,
        moderationState: { not: ChatModerationState.HIDDEN },
      },
      select: {
        id: true,
        conversationId: true,
        senderUserId: true,
      },
    });
    if (!pending.length) return;

    const deliveredAt = new Date();
    await this.prisma.chatMessage.updateMany({
      where: { id: { in: pending.map((item) => item.id) } },
      data: { deliveredAt },
    });

    const deliveredAtIso = deliveredAt.toISOString();
    for (const message of pending) {
      const payload = {
        conversationId: message.conversationId,
        messageId: message.id,
        deliveredAt: deliveredAtIso,
      };
      server.to(`conversation:${message.conversationId}`).emit('chat:delivered', payload);
      server.to(`user:${message.senderUserId}`).emit('chat:delivered', payload);
    }
  }

  async setConversationPinned(userId: string, conversationId: string, pinned: boolean) {
    await this.assertConversationMember(userId, conversationId);
    await this.prisma.chatParticipantState.updateMany({
      where: { conversationId, userId },
      data: { archivedAt: pinned ? new Date() : null },
    });
    return { success: true, pinned };
  }

  /**
   * Mute chat notifications for this participant.
   * muted=true with no until → indefinite; muted=false clears mute.
   */
  async setConversationMuted(
    userId: string,
    conversationId: string,
    muted: boolean,
    mutedUntilIso?: string | null,
  ) {
    await this.assertConversationMember(userId, conversationId);

    let mutedUntil: Date | null = null;
    if (muted) {
      if (mutedUntilIso) {
        const parsed = new Date(mutedUntilIso);
        if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
          throw new BadRequestException('mutedUntil must be a future timestamp');
        }
        mutedUntil = parsed;
      } else {
        // Indefinite mute (far future sentinel).
        mutedUntil = new Date('9999-12-31T23:59:59.000Z');
      }
    }

    await this.prisma.chatParticipantState.updateMany({
      where: { conversationId, userId },
      data: { mutedUntil },
    });

    return {
      success: true,
      muted: Boolean(mutedUntil),
      mutedUntil,
    };
  }

  async setConversationHidden(userId: string, conversationId: string, hidden: boolean) {
    await this.assertConversationMember(userId, conversationId);
    await this.prisma.chatParticipantState.updateMany({
      where: { conversationId, userId },
      data: { hiddenAt: hidden ? new Date() : null },
    });
    if (hidden) {
      await this.setActiveConversation(userId, null);
    }
    return { success: true, hidden };
  }

  /**
   * Delete chat for the current user only: hide the conversation and mark all
   * existing messages as deleted-for-me so they do not reappear if the chat is
   * opened again from a profile.
   */
  async deleteConversationForMe(userId: string, conversationId: string) {
    await this.assertConversationMember(userId, conversationId);
    const now = new Date();

    const messages = await this.prisma.chatMessage.findMany({
      where: { conversationId },
      select: { id: true },
    });
    const messageIds = messages.map((item) => item.id);

    if (messageIds.length > 0) {
      await this.prisma.chatMessageUserState.createMany({
        data: messageIds.map((messageId) => ({
          messageId,
          userId,
          deletedForMeAt: now,
        })),
        skipDuplicates: true,
      });
      await this.prisma.chatMessageUserState.updateMany({
        where: {
          userId,
          messageId: { in: messageIds },
        },
        data: { deletedForMeAt: now },
      });
    }

    await this.prisma.chatParticipantState.updateMany({
      where: { conversationId, userId },
      data: {
        hiddenAt: now,
        unreadCount: 0,
        lastReadMessageId: null,
      },
    });
    await this.setActiveConversation(userId, null);

    return { success: true, deleted: true };
  }

  async sendMessageToProfile(
    server: Server,
    fromUserId: string,
    dto: SendChatMessageDto,
    files: Array<UploadedChatFile> = [],
  ) {
    await this.touchUserLastSeen(fromUserId);
    await this.assertCanSendChatMessage(fromUserId);

    const content = dto.content?.trim() || '';
    if (!content && files.length === 0) {
      throw new BadRequestException('Message content or an attachment is required');
    }

    await this.assertMessagingRateLimit(fromUserId, dto.toProfileId);

    const { conversation, otherProfile, senderProfile } = await this.getOrCreateConversationForProfile(
      fromUserId,
      dto.toProfileId,
    );
    let replyToMessageId: string | null = null;
    if (dto.replyToMessageId) {
      const replyTarget = await this.prisma.chatMessage.findFirst({
        where: {
          id: dto.replyToMessageId,
          conversationId: conversation.id,
          deletedAt: null,
        },
        select: {
          id: true,
          senderUserId: true,
        },
      });
      if (!replyTarget) {
        throw new BadRequestException('Reply target is not available in this conversation');
      }
      replyToMessageId = replyTarget.id;
    }

    const moderation = await this.evaluateModeration(fromUserId, content, files);
    const aad = this.messageAad(conversation.id);
    const encrypted = this.chatCryptoService.encrypt(content || '[attachment]', aad);
    const messageType = this.resolveMessageType(content, files);
    const previewText = this.buildSafePreviewText(content, files, messageType);

    const now = new Date();
    const recipientUserId = this.otherParticipantId(conversation, fromUserId);
    const { deliveredAt, readAt } = await this.resolveLiveReceiptTimes(
      recipientUserId,
      conversation.id,
      moderation.state === ChatModerationState.HIDDEN,
    );
    const recipientViewing = this.isUserViewingConversation(recipientUserId, conversation.id);
    const result = await this.prisma.$transaction(async (tx) => {
      const message = await tx.chatMessage.create({
        data: {
          conversationId: conversation.id,
          senderUserId: fromUserId,
          messageType,
          ciphertext: encrypted.ciphertext,
          iv: encrypted.iv,
          authTag: encrypted.authTag,
          keyVersion: encrypted.keyVersion,
          replyToMessageId,
          previewText,
          moderationState: moderation.state,
          flaggedReason: moderation.reason,
          sentAt: now,
          deliveredAt,
          readAt,
        },
      });

      if (files.length > 0) {
        await Promise.all(files.map((file) => this.storeAttachment(tx, message.id, conversation.id, file)));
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

      await tx.chatParticipantState.updateMany({
        where: { conversationId: conversation.id, userId: recipientUserId },
        data: {
          unreadCount: {
            increment:
              moderation.state === ChatModerationState.HIDDEN || recipientViewing ? 0 : 1,
          },
          ...(recipientViewing
            ? { lastReadMessageId: message.id }
            : {}),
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
              messageType,
              contentFingerprint: content
                ? createHash('sha256').update(content.slice(0, 200)).digest('hex').slice(0, 16)
                : null,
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
        include: {
          attachments: true,
          replyToMessage: {
            include: {
              attachments: true,
            },
          },
          reactions: true,
        },
      });
    });

    const payload = this.toPublicMessagePayload(result, fromUserId, {
      includeReadAt: await this.userAllowsReadReceipts(fromUserId),
    });

    if (moderation.state !== ChatModerationState.HIDDEN) {
      server.to(`conversation:${conversation.id}`).emit('chat:message', payload);
      server.to(`user:${recipientUserId}`).emit('chat:message', payload);

      if (this.activeConversationByUser.get(recipientUserId) !== conversation.id) {
        try {
          if (!(await this.isConversationMutedForUser(recipientUserId, conversation.id))) {
            await this.notificationsService.createChatMessageNotification({
              recipientUserId,
              senderProfileId: senderProfile.id,
              senderProfileName: senderProfile.candidateFullName,
              conversationId: conversation.id,
              messageId: result.id,
              previewText:
                payload.previewText === SAFE_PREVIEW_MESSAGE
                  ? 'Sent you a message'
                  : payload.previewText,
            });
          }
        } catch (err) {
          // Notification failure must not break message delivery
        }
      }
    }

    return {
      message: payload,
      conversationId: conversation.id,
      blockedByModeration: moderation.state === ChatModerationState.HIDDEN,
      recipientProfileId: otherProfile.id,
    };
  }

  /**
   * Pre-mutual exception: one text message + INTEREST to a candidate who allows
   * direct first messages. Further sends still require mutual interest.
   */
  async sendFirstMessageWithInterest(
    server: Server,
    fromUserId: string,
    dto: SendFirstMessageDto,
  ) {
    await this.touchUserLastSeen(fromUserId);
    await this.assertCanSendChatMessage(fromUserId);

    const content = String(dto.content || '').trim();
    if (!content) {
      throw new BadRequestException('Message content is required');
    }
    if (content.length > DIRECT_FIRST_MESSAGE_MAX_LENGTH) {
      throw new BadRequestException(
        `First message must be ${DIRECT_FIRST_MESSAGE_MAX_LENGTH} characters or fewer`,
      );
    }

    await this.assertMessagingRateLimit(fromUserId, dto.toProfileId);

    const senderProfile = await this.prisma.profile.findFirst({
      where: { candidateUserId: fromUserId },
      include: {
        photos: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
          take: 1,
          select: { url: true },
        },
      },
    });
    if (!senderProfile) {
      throw new ForbiddenException('Only claimed candidate accounts can send a first message');
    }

    const otherProfile = await this.prisma.profile.findUnique({
      where: { id: dto.toProfileId },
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
    if (otherProfile.candidateUserId === fromUserId) {
      throw new BadRequestException('You cannot message your own profile');
    }

    const recipientUserId = otherProfile.candidateUserId;

    const isBlocked = await this.hasBlockRelationship(
      fromUserId,
      senderProfile.id,
      otherProfile.id,
      recipientUserId,
    );
    if (isBlocked) {
      throw new ForbiddenException('Chat is unavailable because one of the profiles is blocked');
    }

    const hasMutual = await this.hasMutualInterestAccepted(
      fromUserId,
      senderProfile.id,
      otherProfile.id,
      recipientUserId,
    );
    if (hasMutual) {
      throw new BadRequestException(
        'Chat is already unlocked. Send messages from the conversation instead.',
      );
    }

    const recipientSettings = await this.prisma.userSettings.findUnique({
      where: { userId: recipientUserId },
      select: { allowDirectFirstMessage: true },
    });
    // Missing settings row → default true (same as schema / mapPreferences).
    if (recipientSettings?.allowDirectFirstMessage === false) {
      throw new ForbiddenException(
        'This member does not accept first messages. Chat unlocks after mutual interest.',
      );
    }

    // Deny either direction closes this path (same spirit as interest UI).
    const denyType = 'DENY' as unknown as InteractionType;
    const denyEither = await this.prisma.profileInteraction.count({
      where: {
        OR: [
          {
            actorUserId: fromUserId,
            targetProfileId: otherProfile.id,
            type: denyType,
          },
          {
            actorUserId: recipientUserId,
            targetProfileId: senderProfile.id,
            type: denyType,
          },
        ],
      },
    });
    if (denyEither > 0) {
      throw new ForbiddenException('Chat is unavailable for this profile');
    }

    const [participantAUserId, participantBUserId] = [fromUserId, recipientUserId].sort();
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

    const priorSenderMessages = await this.prisma.chatMessage.count({
      where: {
        conversationId: conversation.id,
        senderUserId: fromUserId,
        deletedAt: null,
      },
    });
    if (priorSenderMessages > 0) {
      throw new ForbiddenException(
        'You already sent a first message. Further chat unlocks after mutual interest.',
      );
    }

    // Upsert INTEREST (and clear own DENY on this target, matching interactions flow).
    await assertPhotoInterestQuota({
      prisma: this.prisma,
      actorUserId: fromUserId,
      actorRole: Role.CANDIDATE,
      targetProfileId: otherProfile.id,
    });
    await this.prisma.profileInteraction.deleteMany({
      where: {
        actorUserId: fromUserId,
        targetProfileId: otherProfile.id,
        type: denyType,
      },
    });
    await this.prisma.profileInteraction.upsert({
      where: {
        actorUserId_targetProfileId_type: {
          actorUserId: fromUserId,
          targetProfileId: otherProfile.id,
          type: InteractionType.INTEREST,
        },
      },
      create: {
        actorUserId: fromUserId,
        targetProfileId: otherProfile.id,
        type: InteractionType.INTEREST,
      },
      update: {},
    });

    try {
      const actor = { userId: fromUserId, role: Role.CANDIDATE } as any;
      await this.notificationsService.removeInterestDeniedNotification({
        actor,
        recipientUserId,
        targetProfileId: otherProfile.id,
      });
      await this.notificationsService.syncInteractionNotification({
        actor,
        recipientUserId,
        targetProfileId: otherProfile.id,
        type: InteractionType.INTEREST,
      });
    } catch {
      // Interest notification failure must not block the message.
    }

    const moderation = await this.evaluateModeration(fromUserId, content, []);
    const aad = this.messageAad(conversation.id);
    const encrypted = this.chatCryptoService.encrypt(content, aad);
    const messageType = ChatMessageType.TEXT;
    const previewText = this.buildSafePreviewText(content, [], messageType);
    const now = new Date();
    const { deliveredAt, readAt } = await this.resolveLiveReceiptTimes(
      recipientUserId,
      conversation.id,
      moderation.state === ChatModerationState.HIDDEN,
    );
    const recipientViewing = this.isUserViewingConversation(recipientUserId, conversation.id);

    const result = await this.prisma.$transaction(async (tx) => {
      const message = await tx.chatMessage.create({
        data: {
          conversationId: conversation.id,
          senderUserId: fromUserId,
          messageType,
          ciphertext: encrypted.ciphertext,
          iv: encrypted.iv,
          authTag: encrypted.authTag,
          keyVersion: encrypted.keyVersion,
          previewText,
          moderationState: moderation.state,
          flaggedReason: moderation.reason,
          sentAt: now,
          deliveredAt,
          readAt,
        },
      });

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

      await tx.chatParticipantState.updateMany({
        where: { conversationId: conversation.id, userId: recipientUserId },
        data: {
          unreadCount: {
            increment:
              moderation.state === ChatModerationState.HIDDEN || recipientViewing ? 0 : 1,
          },
          ...(recipientViewing
            ? { lastReadMessageId: message.id }
            : {}),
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
              firstMessageWithInterest: true,
              contentFingerprint: createHash('sha256')
                .update(content.slice(0, 200))
                .digest('hex')
                .slice(0, 16),
            },
          },
        });
      }

      return tx.chatMessage.findUniqueOrThrow({
        where: { id: message.id },
        include: {
          attachments: true,
          replyToMessage: {
            include: {
              attachments: true,
            },
          },
          reactions: true,
        },
      });
    });

    const payload = this.toPublicMessagePayload(result, fromUserId, {
      includeReadAt: await this.userAllowsReadReceipts(fromUserId),
    });

    if (moderation.state !== ChatModerationState.HIDDEN) {
      server.to(`conversation:${conversation.id}`).emit('chat:message', payload);
      server.to(`user:${recipientUserId}`).emit('chat:message', payload);

      if (this.activeConversationByUser.get(recipientUserId) !== conversation.id) {
        try {
          if (!(await this.isConversationMutedForUser(recipientUserId, conversation.id))) {
            await this.notificationsService.createChatMessageNotification({
              recipientUserId,
              senderProfileId: senderProfile.id,
              senderProfileName: senderProfile.candidateFullName,
              conversationId: conversation.id,
              messageId: result.id,
              previewText:
                payload.previewText === SAFE_PREVIEW_MESSAGE
                  ? 'Sent you a message'
                  : payload.previewText,
            });
          }
        } catch {
          // Notification failure must not break message delivery
        }
      }
    }

    return {
      message: payload,
      conversationId: conversation.id,
      interestSent: true,
      firstMessage: true,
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

  async toggleMessageReaction(server: Server, userId: string, messageId: string, reactionKey: string) {
    const normalizedReaction = reactionKey.trim();
    if (!normalizedReaction) {
      throw new BadRequestException('Reaction is required');
    }

    const message = await this.prisma.chatMessage.findUnique({
      where: { id: messageId },
      select: {
        id: true,
        conversationId: true,
        deletedAt: true,
      },
    });
    if (!message) {
      throw new NotFoundException('Message not found');
    }
    if (message.deletedAt) {
      throw new BadRequestException('Cannot react to a deleted message');
    }

    await this.assertConversationMember(userId, message.conversationId);

    const existing = await this.prisma.chatMessageReaction.findUnique({
      where: {
        messageId_userId: {
          messageId,
          userId,
        },
      },
    });

    if (existing?.reactionKey === normalizedReaction) {
      await this.prisma.chatMessageReaction.delete({
        where: { id: existing.id },
      });
    } else if (existing) {
      await this.prisma.chatMessageReaction.update({
        where: { id: existing.id },
        data: { reactionKey: normalizedReaction },
      });
    } else {
      await this.prisma.chatMessageReaction.create({
        data: {
          messageId,
          userId,
          reactionKey: normalizedReaction,
        },
      });
    }

    const summary = await this.getMessageReactionSummary(messageId, userId);
    server.to(`conversation:${message.conversationId}`).emit('chat:message-reaction', {
      conversationId: message.conversationId,
      messageId,
      reactions: summary,
    });
    return { success: true, messageId, reactions: summary };
  }

  async deleteMessageForMe(userId: string, messageId: string) {
    const message = await this.prisma.chatMessage.findUnique({
      where: { id: messageId },
      select: {
        id: true,
        conversationId: true,
      },
    });
    if (!message) {
      throw new NotFoundException('Message not found');
    }

    await this.assertConversationMember(userId, message.conversationId);
    await this.prisma.chatMessageUserState.upsert({
      where: {
        messageId_userId: {
          messageId,
          userId,
        },
      },
      update: {
        deletedForMeAt: new Date(),
      },
      create: {
        messageId,
        userId,
        deletedForMeAt: new Date(),
      },
    });
    return { success: true, messageId };
  }

  async deleteMessageForEveryone(server: Server, userId: string, messageId: string) {
    const message = await this.prisma.chatMessage.findUnique({
      where: { id: messageId },
      select: {
        id: true,
        conversationId: true,
        senderUserId: true,
        sentAt: true,
        deletedAt: true,
      },
    });
    if (!message) {
      throw new NotFoundException('Message not found');
    }

    await this.assertConversationMember(userId, message.conversationId);

    if (message.senderUserId !== userId) {
      throw new ForbiddenException('Only the sender can delete for everyone');
    }
    if (message.deletedAt) {
      return { success: true, messageId };
    }
    if (Date.now() - message.sentAt.getTime() > DELETE_FOR_EVERYONE_WINDOW_MS) {
      throw new BadRequestException('Delete for everyone window has expired');
    }

    const deletedAt = new Date();
    const wiped = this.chatCryptoService.encrypt('', this.messageAad(message.conversationId));
    await this.prisma.chatMessage.update({
      where: { id: messageId },
      data: {
        deletedAt,
        previewText: SAFE_PREVIEW_DELETED,
        ciphertext: wiped.ciphertext,
        iv: wiped.iv,
        authTag: wiped.authTag,
        keyVersion: wiped.keyVersion,
      },
    });

    const attachments = await this.prisma.chatMessageAttachment.findMany({
      where: { messageId },
      select: { storageKey: true },
    });
    for (const attachment of attachments) {
      try {
        const absolutePath = join(this.storageRoot, attachment.storageKey);
        if (existsSync(absolutePath)) {
          writeFileSync(absolutePath, Buffer.alloc(0));
        }
      } catch {
        // Best-effort wipe; message ciphertext already replaced.
      }
    }

    const latestVisibleMessage = await this.prisma.chatMessage.findFirst({
      where: {
        conversationId: message.conversationId,
      },
      orderBy: [{ sentAt: 'desc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        sentAt: true,
      },
    });

    await this.prisma.chatConversation.update({
      where: { id: message.conversationId },
      data: {
        lastMessageId: latestVisibleMessage?.id ?? null,
        lastMessageAt: latestVisibleMessage?.sentAt ?? deletedAt,
      },
    });

    server.to(`conversation:${message.conversationId}`).emit('chat:message-deleted', {
      conversationId: message.conversationId,
      messageId,
      deletedAt: deletedAt.toISOString(),
      scope: 'everyone',
    });
    return { success: true, messageId, deletedAt: deletedAt.toISOString() };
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

    const absolutePath = join(this.storageRoot, attachment.storageKey);
    if (!existsSync(absolutePath)) {
      throw new NotFoundException('Attachment file not found');
    }
    const raw = readFileSync(absolutePath);
    const buffer = this.chatCryptoService.decryptBuffer(
      raw,
      this.messageAad(attachment.message.conversationId),
    );

    return {
      buffer,
      mimeType: attachment.mimeType,
      byteSize: buffer.length,
      watermarkRequired: attachment.watermarkRequired,
      originalFileName: attachment.originalFileName,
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
          previewText: event.message.deletedAt
            ? SAFE_PREVIEW_DELETED
            : this.safeDecryptMessage(event.message) || this.toSafePreviewText(event.message),
          sentAt: event.message.sentAt,
        },
        surroundingContext: context
          .slice(Math.max(0, flaggedIndex - 2), flaggedIndex + 3)
          .map((item) => ({
            id: item.id,
            senderUserId: item.senderUserId,
            previewText: item.deletedAt
              ? SAFE_PREVIEW_DELETED
              : this.safeDecryptMessage(item) || this.toSafePreviewText(item),
            sentAt: item.sentAt,
            moderationState: item.moderationState,
          })),
      });
    }

    return items;
  }

  private async getOrCreateConversationForProfile(userId: string, profileId: string) {
    const actor = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });
    if (!actor) {
      throw new ForbiddenException('Chat is unavailable for this account');
    }
    if (actor.role === Role.CREATOR) {
      return this.getOrCreateCreatorConversationForProfile(userId, profileId);
    }
    if (actor.role !== Role.CANDIDATE) {
      throw new ForbiddenException('Chat is only available to candidates and creators');
    }
    return this.getOrCreateCandidateConversationForProfile(userId, profileId);
  }

  /** Candidate ↔ candidate only. Never opens a thread with a creator user. */
  private async getOrCreateCandidateConversationForProfile(userId: string, profileId: string) {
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
        candidateUser: { select: { id: true, role: true } },
      },
    });

    if (!otherProfile || !otherProfile.candidateUserId) {
      throw new NotFoundException('Candidate profile not available for chat');
    }

    if (otherProfile.candidateUserId === userId) {
      throw new BadRequestException('You cannot message your own profile');
    }

    // Hard rule: never candidate ↔ creator chat.
    if (otherProfile.candidateUser?.role !== Role.CANDIDATE) {
      throw new ForbiddenException('Chat with family managers is not available from candidate accounts');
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

    const conversation = await this.upsertConversationPair(userId, otherProfile.candidateUserId);
    return { conversation, otherProfile, senderProfile };
  }

  /**
   * Creator ↔ creator only after mutual interest on managed profiles.
   * Participants are the two creator userIds — never the candidate accounts.
   */
  private async getOrCreateCreatorConversationForProfile(userId: string, profileId: string) {
    const senderProfile = await this.prisma.profile.findFirst({
      where: { createdByUserId: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        photos: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
          take: 1,
          select: { url: true },
        },
      },
    });

    if (!senderProfile) {
      throw new ForbiddenException('Create a profile before messaging other families');
    }

    const otherProfile = await this.prisma.profile.findUnique({
      where: { id: profileId },
      include: {
        photos: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
          take: 1,
          select: { url: true },
        },
        createdByUser: { select: { id: true, role: true } },
      },
    });

    if (!otherProfile?.createdByUserId || !otherProfile.createdByUser) {
      throw new NotFoundException('Family manager profile not available for chat');
    }

    if (otherProfile.createdByUserId === userId) {
      throw new BadRequestException('You cannot message your own profile');
    }

    // Hard rule: never creator ↔ candidate chat.
    if (otherProfile.createdByUser.role !== Role.CREATOR) {
      throw new ForbiddenException('Family managers can only message other family managers');
    }

    const otherCreatorUserId = otherProfile.createdByUserId;

    const [hasMutualAccess, isBlocked] = await Promise.all([
      this.hasMutualInterestBetweenActors(
        userId,
        senderProfile.id,
        otherCreatorUserId,
        otherProfile.id,
      ),
      this.hasBlockRelationship(userId, senderProfile.id, otherProfile.id, otherCreatorUserId),
    ]);

    if (!hasMutualAccess) {
      throw new ForbiddenException('Chat unlocks only after mutual interest acceptance');
    }

    if (isBlocked) {
      throw new ForbiddenException('Chat is unavailable because one of the profiles is blocked');
    }

    const conversation = await this.upsertConversationPair(userId, otherCreatorUserId);
    return { conversation, otherProfile, senderProfile };
  }

  private async upsertConversationPair(userIdA: string, userIdB: string) {
    const [participantAUserId, participantBUserId] = [userIdA, userIdB].sort();
    return this.prisma.chatConversation.upsert({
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
  }

  /** Mutual INTEREST where each actor targeted the other's managed profile. */
  private async hasMutualInterestBetweenActors(
    actorAUserId: string,
    profileAId: string,
    actorBUserId: string,
    profileBId: string,
  ) {
    const [aToB, bToA] = await Promise.all([
      this.prisma.profileInteraction.count({
        where: {
          actorUserId: actorAUserId,
          targetProfileId: profileBId,
          type: InteractionType.INTEREST,
        },
      }),
      this.prisma.profileInteraction.count({
        where: {
          actorUserId: actorBUserId,
          targetProfileId: profileAId,
          type: InteractionType.INTEREST,
        },
      }),
    ]);
    return aToB > 0 && bToA > 0;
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
      // Allow regular URLs in chat messages; only keep contact-sharing keywords risky.
      /wa\.me/i,
      /whatsapp/i,
      /telegram/i,
      /\b\d{10}\b/,
      /@\w+\./,
    ];

    const hasOversized = files.some((file) => (file.size || file.buffer?.length || 0) > MAX_CHAT_ATTACHMENT_BYTES);
    if (hasOversized) {
      throw new BadRequestException('Each attachment must be 10MB or smaller');
    }

    for (const file of files) {
      const sniffed = sniffAttachmentMime(file.buffer);
      if (!sniffed || !SAFE_ATTACHMENT_TYPES.includes(sniffed)) {
        throw new BadRequestException('Only JPEG, PNG, WEBP, PDF and Word documents are supported');
      }
      // Prefer sniffed type over client-reported MIME.
      file.mimetype = sniffed;
    }

    const hasUnsafeType = files.some((file) => !SAFE_ATTACHMENT_TYPES.includes(file.mimetype));
    if (hasUnsafeType) {
      throw new BadRequestException('Only JPEG, PNG, WEBP, PDF and Word documents are supported');
    }

    const repeatedCount = content
      ? await this.countRepeatedContent(userId, content)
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

  private async storeAttachment(
    tx: any,
    messageId: string,
    conversationId: string,
    file: UploadedChatFile,
  ) {
    const dateFolder = new Date().toISOString().slice(0, 10);
    const fileName = `${randomUUID()}-${file.originalname.replace(/[^a-zA-Z0-9_.-]/g, '_')}.enc`;
    const relativePath = join(dateFolder, fileName);
    const absoluteDir = join(this.storageRoot, dateFolder);
    if (!existsSync(absoluteDir)) {
      mkdirSync(absoluteDir, { recursive: true });
    }

    const encrypted = this.chatCryptoService.encryptBuffer(
      file.buffer,
      this.messageAad(conversationId),
    );
    writeFileSync(join(this.storageRoot, relativePath), encrypted);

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

  private truncatePreviewText(text: string, max = 120): string {
    const normalized = String(text || '').replace(/\s+/g, ' ').trim();
    if (!normalized) return '';
    if (normalized.length <= max) return normalized;
    return `${normalized.slice(0, Math.max(1, max - 1))}…`;
  }

  private previewFromContentOrMeta(
    content: string,
    message: {
      messageType?: ChatMessageType | string | null;
      previewText?: string | null;
      attachments?: Array<{ mimeType?: string | null }>;
      moderationState?: ChatModerationState | string | null;
    },
  ): string {
    if (message.moderationState === ChatModerationState.HIDDEN) {
      return SAFE_PREVIEW_MESSAGE;
    }

    const attachments = message.attachments || [];
    const type = message.messageType;
    if (
      type === ChatMessageType.IMAGE
      || (attachments.length > 0 && attachments.every((item) => item.mimeType?.startsWith(IMAGE_PREFIX)))
    ) {
      return attachments.length > 1 ? `${attachments.length} photos` : SAFE_PREVIEW_PHOTO;
    }
    if (type === ChatMessageType.DOCUMENT || attachments.length > 0) {
      return attachments.length > 1 ? `${attachments.length} attachments` : SAFE_PREVIEW_DOCUMENT;
    }

    const plain = String(content || '').trim();
    if (plain && plain !== '[attachment]') {
      return this.truncatePreviewText(plain);
    }

    return this.toSafePreviewText(message);
  }

  /**
   * Conversation-list preview for authenticated members.
   * DB still stores opaque labels only; plaintext is decrypted at read time.
   */
  private toMemberPreviewText(message: {
    id?: string;
    conversationId?: string;
    deletedAt?: Date | string | null;
    messageType?: ChatMessageType | string | null;
    previewText?: string | null;
    ciphertext?: string;
    iv?: string;
    authTag?: string;
    keyVersion?: string | null;
    attachments?: Array<{ mimeType?: string | null }>;
    moderationState?: ChatModerationState | string | null;
  }): string {
    if (message.deletedAt) {
      return SAFE_PREVIEW_DELETED;
    }

    let content = '';
    if (message.ciphertext && message.iv && message.authTag) {
      content = this.safeDecryptMessage({
        id: message.id,
        conversationId: message.conversationId,
        ciphertext: message.ciphertext,
        iv: message.iv,
        authTag: message.authTag,
        keyVersion: message.keyVersion,
      });
    }

    return this.previewFromContentOrMeta(content, message);
  }

  private buildSafePreviewText(
    content: string,
    files: Array<UploadedChatFile>,
    messageType: ChatMessageType,
  ): string {
    if (messageType === ChatMessageType.IMAGE) {
      return files.length > 1 ? `${files.length} photos` : SAFE_PREVIEW_PHOTO;
    }
    if (messageType === ChatMessageType.DOCUMENT || files.length > 0) {
      return files.length > 1 ? `${files.length} attachments` : SAFE_PREVIEW_DOCUMENT;
    }
    if (content) {
      return SAFE_PREVIEW_MESSAGE;
    }
    return SAFE_PREVIEW_MESSAGE;
  }

  private toSafePreviewText(message: {
    deletedAt?: Date | string | null;
    messageType?: ChatMessageType | string | null;
    previewText?: string | null;
    attachments?: Array<{ mimeType?: string | null }>;
  }): string {
    if (message.deletedAt) {
      return SAFE_PREVIEW_DELETED;
    }

    const attachments = message.attachments || [];
    const type = message.messageType;
    if (
      type === ChatMessageType.IMAGE
      || (attachments.length > 0 && attachments.every((item) => item.mimeType?.startsWith(IMAGE_PREFIX)))
    ) {
      return attachments.length > 1 ? `${attachments.length} photos` : SAFE_PREVIEW_PHOTO;
    }
    if (type === ChatMessageType.DOCUMENT || attachments.length > 0) {
      return attachments.length > 1 ? `${attachments.length} attachments` : SAFE_PREVIEW_DOCUMENT;
    }

    const stored = (message.previewText || '').trim();
    if (
      stored === SAFE_PREVIEW_MESSAGE
      || stored === SAFE_PREVIEW_PHOTO
      || stored === SAFE_PREVIEW_DOCUMENT
      || stored === SAFE_PREVIEW_DELETED
      || stored.endsWith(' photos')
      || stored.endsWith(' attachments')
    ) {
      return stored;
    }

    // Discard historical plaintext previews that were stored before Phase 1.
    return SAFE_PREVIEW_MESSAGE;
  }

  private async countRepeatedContent(userId: string, content: string): Promise<number> {
    const needle = content.slice(0, 120);
    if (!needle) {
      return 0;
    }

    const recent = await this.prisma.chatMessage.findMany({
      where: {
        senderUserId: userId,
        sentAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        deletedAt: null,
      },
      select: {
        id: true,
        conversationId: true,
        ciphertext: true,
        iv: true,
        authTag: true,
        keyVersion: true,
      },
      orderBy: { sentAt: 'desc' },
      take: 50,
    });

    let count = 0;
    for (const message of recent) {
      const plain = this.safeDecryptMessage(message);
      if (plain.slice(0, 120) === needle) {
        count += 1;
      }
    }
    return count;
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

  async getChatIdentityAccess(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        role: true,
        createdAt: true,
        emailVerified: true,
        phoneVerified: true,
        candidateProfile: { select: { verificationStatus: true } },
      },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const emailVerified = Boolean(user.emailVerified);
    const phoneVerified = Boolean(user.phoneVerified);
    const verificationStatus = user.candidateProfile?.verificationStatus || 'DOCUMENT_PENDING';
    // Creators are exempt from the candidate selfie Trusted Member send gate.
    const identityUnlocked =
      user.role === Role.CREATOR || isChatIdentityUnlocked(verificationStatus);
    const accountAgeDays = getAccountAgeDays(user.createdAt);
    const identityPhase = identityUnlocked ? 'none' : getChatIdentityPhase(accountAgeDays);
    const contactMessage = chatContactVerificationMessage(emailVerified, phoneVerified);
    const identityReminder = buildChatIdentityReminder(identityPhase);
    // When selfie verification is off, identityUnlocked is always true
    // (no day-7 send block). Re-enable master flag to restore Trusted Member chat gate.
    // Email/phone are soft reminders only (do not block send).
    const canSendMessages = identityUnlocked || identityPhase !== 'blocked';

    return {
      emailVerified,
      phoneVerified,
      contactMessage,
      verificationStatus,
      identityUnlocked,
      accountAgeDays,
      identityPhase,
      canSendMessages,
      identityReminder,
      // Trusted-Member copy — only meaningful when the identity gate is on.
      benefits: identityReminder
        ? [
          'Other members know you are genuine',
          'Increased trust in conversations',
          'Continue chatting without interruption',
          'A safer community for everyone',
        ]
        : [],
      privacyNote: identityReminder
        ? 'We only accept a clear selfie. It is securely encrypted, never shown to other members, and used only for identity verification.'
        : null,
    };
  }

  private async assertCanSendChatMessage(userId: string) {
    const access = await this.getChatIdentityAccess(userId);
    if (!access.canSendMessages) {
      throw new ForbiddenException({
        statusCode: 403,
        error: 'Forbidden',
        code: CHAT_IDENTITY_SEND_BLOCKED_CODE,
        message: access.identityReminder?.title
          || 'Identity verification is required to continue chatting',
        identityPhase: access.identityPhase,
        verificationStatus: access.verificationStatus,
      });
    }
  }

  private async touchUserLastSeen(userId: string) {
    await this.prisma.user.updateMany({
      where: { id: userId },
      data: { lastSeenAt: new Date() },
    });
  }

  private toPublicMessagePayload(
    message: any,
    viewerUserId: string,
    options?: {
      includeReadAt?: boolean;
    },
  ) {
    const deleted = Boolean(message.deletedAt);
    const content =
      deleted || message.moderationState === ChatModerationState.HIDDEN
        ? ''
        : this.safeDecryptMessage(message);
    return {
      id: message.id,
      conversationId: message.conversationId,
      senderUserId: message.senderUserId,
      messageType: message.messageType,
      content,
      previewText: deleted
        ? SAFE_PREVIEW_DELETED
        : this.previewFromContentOrMeta(content, message),
      deletedAt: message.deletedAt,
      replyToMessageId: message.replyToMessageId ?? null,
      replyTo:
        message.replyToMessage && !message.replyToMessage.deletedAt
          ? {
              id: message.replyToMessage.id,
              senderUserId: message.replyToMessage.senderUserId,
              content:
                message.replyToMessage.moderationState === ChatModerationState.HIDDEN
                  ? ''
                  : this.safeDecryptMessage(message.replyToMessage),
              previewText: this.toSafePreviewText(message.replyToMessage),
              messageType: message.replyToMessage.messageType,
            }
          : null,
      sentAt: message.sentAt,
      deliveredAt: message.deliveredAt,
      readAt: options?.includeReadAt === false ? null : message.readAt,
      moderationState: message.moderationState,
      reactions: this.groupMessageReactions(message.reactions || [], viewerUserId),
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

  private async getMessageReactionSummary(messageId: string, viewerUserId: string) {
    const reactions = await this.prisma.chatMessageReaction.findMany({
      where: { messageId },
      orderBy: [{ createdAt: 'asc' }],
    });
    return this.groupMessageReactions(reactions, viewerUserId);
  }

  private groupMessageReactions(reactions: Array<{ reactionKey: string; userId: string }>, viewerUserId: string) {
    const grouped = new Map<
      string,
      {
        reactionKey: string;
        count: number;
        reactedByMe: boolean;
      }
    >();

    for (const reaction of reactions) {
      const current = grouped.get(reaction.reactionKey) ?? {
        reactionKey: reaction.reactionKey,
        count: 0,
        reactedByMe: false,
      };
      current.count += 1;
      current.reactedByMe = current.reactedByMe || reaction.userId === viewerUserId;
      grouped.set(reaction.reactionKey, current);
    }

    return Array.from(grouped.values());
  }

  private messageAad(conversationId: string): string {
    return `chat:${conversationId}`;
  }

  private async isConversationMutedForUser(
    userId: string,
    conversationId: string,
  ): Promise<boolean> {
    const state = await this.prisma.chatParticipantState.findFirst({
      where: { userId, conversationId },
      select: { mutedUntil: true },
    });
    if (!state?.mutedUntil) return false;
    return new Date(state.mutedUntil).getTime() > Date.now();
  }

  private safeDecryptMessage(message: {
    id?: string;
    conversationId?: string;
    ciphertext: string;
    iv: string;
    authTag: string;
    keyVersion?: string | null;
  }): string {
    try {
      const aad = message.conversationId ? this.messageAad(message.conversationId) : undefined;
      return this.chatCryptoService.decrypt(message, aad);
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
