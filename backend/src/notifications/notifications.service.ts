import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ChatCryptoService } from '../chat/chat-crypto.service';
import { ChatMessageType, InteractionType, NotificationType, Prisma, Role } from '../prisma/client';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { PrismaService } from '../prisma/prisma.service';
import { RemovePushSubscriptionDto } from './dto/remove-push-subscription.dto';
import { RegisterNativePushDto } from './dto/register-native-push.dto';
import { SavePushSubscriptionDto } from './dto/save-push-subscription.dto';
import { UnregisterNativePushDto } from './dto/unregister-native-push.dto';
import { NotificationsGateway } from './notifications.gateway';
import { PushNotificationsService } from './push-notifications.service';
import { FcmPushService } from './fcm-push.service';
import { WhatsAppService } from '../whatsapp/whatsapp.service';
import {
	interestSenderKindFromRole,
	type InterestSenderKind,
} from '../interactions/interaction-identity.util';

/** Inbox UI only shows the last day. */
const INBOX_WINDOW_MS = 24 * 60 * 60 * 1000;
/** Hard retention — rows older than this are deleted. */
const RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const SAFE_PREVIEW_MESSAGE = 'Message';
const SAFE_PREVIEW_PHOTO = 'Photo';
const SAFE_PREVIEW_DOCUMENT = 'Document';
const SAFE_PREVIEW_DELETED = 'This message was deleted';

type SyncInteractionNotificationInput = {
	actor: AuthenticatedUser;
	recipientUserId: string;
	targetProfileId: string;
	type: InteractionType;
};

type InterestDeniedNotificationInput = {
	actor: AuthenticatedUser;
	recipientUserId: string;
	targetProfileId: string;
};

type CreateChatMessageNotificationInput = {
	recipientUserId: string;
	senderProfileId: string;
	senderProfileName: string;
	conversationId: string;
	messageId: string;
	previewText: string;
};

@Injectable()
export class NotificationsService {
	private readonly logger = new Logger(NotificationsService.name);

	constructor(
		private readonly prisma: PrismaService,
		private readonly pushNotificationsService: PushNotificationsService,
		private readonly fcmPushService: FcmPushService,
		private readonly notificationsGateway: NotificationsGateway,
		private readonly chatCryptoService: ChatCryptoService,
		private readonly whatsAppService: WhatsAppService,
	) {}

	/**
	 * Drop notifications older than 7 days (hourly).
	 * Inbox still only returns the last 24 hours.
	 */
	@Cron('0 20 * * * *')
	async purgeExpiredNotifications() {
		const cutoff = new Date(Date.now() - RETENTION_MS);
		try {
			const result = await this.prisma.notification.deleteMany({
				where: { createdAt: { lt: cutoff } },
			});
			if (result.count > 0) {
				this.logger.log(`Purged ${result.count} notification(s) older than 7 days`);
			}
		} catch (err) {
			this.logger.warn(
				`Notification retention cleanup failed: ${(err as Error)?.message || err}`,
			);
		}
	}

	getPushPublicKey() {
		return {
			publicKey: this.pushNotificationsService.getPublicKey(),
			enabled: this.pushNotificationsService.isConfigured(),
		};
	}

	async getPushStatus(user: AuthenticatedUser) {
		const webEnabled = this.pushNotificationsService.isConfigured();
		const fcmEnabled = this.fcmPushService.isConfigured();
		const [webCount, nativeCount] = await Promise.all([
			webEnabled
				? this.pushNotificationsService.countSubscriptionsForUser(user.userId)
				: Promise.resolve(0),
			fcmEnabled
				? this.fcmPushService.countTokensForUser(user.userId)
				: Promise.resolve(0),
		]);
		const subscribed = webCount > 0 || nativeCount > 0;
		return {
			enabled: webEnabled || fcmEnabled,
			webEnabled,
			fcmEnabled,
			subscribed,
			subscriptionCount: webCount,
			nativeTokenCount: nativeCount,
		};
	}

	async savePushSubscription(
		user: AuthenticatedUser,
		dto: SavePushSubscriptionDto,
	) {
		const { endpoint, keys } = dto.subscription;

		return this.pushNotificationsService.saveSubscription({
			userId: user.userId,
			endpoint,
			p256dh: keys.p256dh,
			auth: keys.auth,
			userAgent: dto.userAgent,
		});
	}

	async removePushSubscription(
		user: AuthenticatedUser,
		dto: RemovePushSubscriptionDto,
	) {
		return this.pushNotificationsService.removeSubscription(user.userId, dto.endpoint);
	}

	async registerNativePushToken(
		user: AuthenticatedUser,
		dto: RegisterNativePushDto,
	) {
		return this.fcmPushService.saveToken({
			userId: user.userId,
			token: dto.token,
			platform: dto.platform,
			userAgent: dto.userAgent,
		});
	}

	async unregisterNativePushToken(
		user: AuthenticatedUser,
		dto: UnregisterNativePushDto,
	) {
		return this.fcmPushService.removeToken(user.userId, dto.token);
	}

	async getUnreadCount(user: AuthenticatedUser) {
		const since = new Date(Date.now() - INBOX_WINDOW_MS);
		const unreadCount = await this.prisma.notification.count({
			where: {
				userId: user.userId,
				createdAt: { gte: since },
				readAt: null,
			},
		});
		return { unreadCount };
	}

	async getNotifications(user: AuthenticatedUser, limit?: number) {
		const take = Math.min(Math.max(limit || 50, 1), 100);
		const since = new Date(Date.now() - INBOX_WINDOW_MS);
		const recentWhere = {
			userId: user.userId,
			createdAt: { gte: since },
		};

		const [notifications, unreadCount] = await Promise.all([
			this.prisma.notification.findMany({
				where: recentWhere,
				orderBy: { createdAt: 'desc' },
				take,
				include: {
					actorProfile: {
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
			}),
			this.prisma.notification.count({
				where: { ...recentWhere, readAt: null },
			}),
		]);

		return {
			unreadCount,
			items: notifications.map((notification) => this.toNotificationItem(notification)),
		};
	}

	async markRead(user: AuthenticatedUser, notificationId: string) {
		const exists = await this.prisma.notification.findFirst({
			where: { id: notificationId, userId: user.userId },
			select: { id: true },
		});

		if (!exists) {
			throw new NotFoundException('Notification not found');
		}

		await this.prisma.notification.update({
			where: { id: notificationId },
			data: { readAt: new Date() },
		});

		return { success: true };
	}

	async markAllRead(user: AuthenticatedUser) {
		const result = await this.prisma.notification.updateMany({
			where: { userId: user.userId, readAt: null },
			data: { readAt: new Date() },
		});

		return { updatedCount: result.count };
	}

	async deleteNotification(user: AuthenticatedUser, notificationId: string) {
		const result = await this.prisma.notification.deleteMany({
			where: { id: notificationId, userId: user.userId },
		});

		if (result.count === 0) {
			throw new NotFoundException('Notification not found');
		}

		return { success: true };
	}

	async syncInteractionNotification(input: SyncInteractionNotificationInput) {
		const notificationType = this.mapInteractionType(input.type);
		if (!notificationType) {
			return;
		}

		const [recipientSettings, actorProfile] = await Promise.all([
			this.prisma.userSettings.findUnique({
				where: { userId: input.recipientUserId },
				select: { notifInterests: true },
			}),
			this.findActorProfile(input.actor.userId),
		]);

		if (recipientSettings && !recipientSettings.notifInterests) {
			return;
		}

		if (!actorProfile) {
			return;
		}

		const actorName = actorProfile.candidateFullName?.trim() || 'Someone';
		const interestSenderKind =
			notificationType === NotificationType.INTEREST_RECEIVED
				? interestSenderKindFromRole(input.actor.role)
				: undefined;
		const content = this.buildNotificationContent(notificationType, actorName, {
			interestSenderKind,
		});

		await this.prisma.notification.upsert({
			where: {
				userId_actorProfileId_targetProfileId_type: {
					userId: input.recipientUserId,
					actorProfileId: actorProfile.id,
					targetProfileId: input.targetProfileId,
					type: notificationType,
				},
			},
			create: {
				userId: input.recipientUserId,
				actorProfileId: actorProfile.id,
				targetProfileId: input.targetProfileId,
				type: notificationType,
				title: content.title,
				message: content.message,
			},
			update: {
				title: content.title,
				message: content.message,
				readAt: null,
				createdAt: new Date(),
			},
		});

		await this.pushNotificationsService.sendToUser({
			userId: input.recipientUserId,
			title: content.title,
			body: content.message,
			type: notificationType,
			url: '/notifications',
			preferenceKey: 'notifInterests',
			icon: this.actorPhotoUrl(actorProfile),
			iconProfileId: actorProfile.id,
		});

		if (notificationType === NotificationType.INTEREST_RECEIVED) {
			await this.sendInterestReceivedWhatsAppSafe({
				recipientUserId: input.recipientUserId,
				senderName: actorName,
			});
		}

		this.notificationsGateway.server
			?.to(`user:${input.recipientUserId}`)
			.emit('notification:new', { type: notificationType });
	}

	async removeInteractionNotification(input: SyncInteractionNotificationInput) {
		const notificationType = this.mapInteractionType(input.type);
		if (!notificationType) {
			return;
		}

		const actorProfile = await this.findActorProfile(input.actor.userId);
		if (!actorProfile) {
			return;
		}

		await this.prisma.notification.deleteMany({
			where: {
				userId: input.recipientUserId,
				actorProfileId: actorProfile.id,
				targetProfileId: input.targetProfileId,
				type: notificationType,
			},
		});
	}

	/** Drop stale "interest received" rows when the viewer denies that profile. */
	async clearInterestReceivedFromProfile(input: {
		recipientUserId: string;
		actorProfileId: string;
	}) {
		await this.prisma.notification.deleteMany({
			where: {
				userId: input.recipientUserId,
				actorProfileId: input.actorProfileId,
				type: NotificationType.INTEREST_RECEIVED,
			},
		});
	}

	async createInterestDeniedNotification(input: InterestDeniedNotificationInput) {
		const [recipientSettings, actorProfile] = await Promise.all([
			this.prisma.userSettings.findUnique({
				where: { userId: input.recipientUserId },
				select: { notifInterests: true },
			}),
			this.findActorProfile(input.actor.userId),
		]);

		if (recipientSettings && !recipientSettings.notifInterests) {
			return;
		}

		if (!actorProfile) {
			return;
		}

		const actorName = actorProfile.candidateFullName?.trim() || 'Someone';
		const content = this.buildNotificationContent(NotificationType.INTEREST_DECLINED, actorName);

		// Drop legacy mistyped INTEREST_RECEIVED "denied" rows for this pair.
		await this.prisma.notification.deleteMany({
			where: {
				userId: input.recipientUserId,
				actorProfileId: actorProfile.id,
				targetProfileId: input.targetProfileId,
				type: NotificationType.INTEREST_RECEIVED,
				OR: [
					{ title: { contains: 'Interest Denied', mode: 'insensitive' } },
					{ message: { contains: 'denied your interest', mode: 'insensitive' } },
				],
			},
		});

		await this.prisma.notification.upsert({
			where: {
				userId_actorProfileId_targetProfileId_type: {
					userId: input.recipientUserId,
					actorProfileId: actorProfile.id,
					targetProfileId: input.targetProfileId,
					type: NotificationType.INTEREST_DECLINED,
				},
			},
			create: {
				userId: input.recipientUserId,
				actorProfileId: actorProfile.id,
				targetProfileId: input.targetProfileId,
				type: NotificationType.INTEREST_DECLINED,
				title: content.title,
				message: content.message,
			},
			update: {
				title: content.title,
				message: content.message,
				readAt: null,
				createdAt: new Date(),
			},
		});

		await this.pushNotificationsService.sendToUser({
			userId: input.recipientUserId,
			title: content.title,
			body: content.message,
			type: NotificationType.INTEREST_DECLINED,
			url: '/notifications',
			preferenceKey: 'notifInterests',
			icon: this.actorPhotoUrl(actorProfile),
			iconProfileId: actorProfile.id,
		});

		this.notificationsGateway.server
			?.to(`user:${input.recipientUserId}`)
			.emit('notification:new', { type: NotificationType.INTEREST_DECLINED });
	}

	async removeInterestDeniedNotification(input: InterestDeniedNotificationInput) {
		const actorProfile = await this.findActorProfile(input.actor.userId);
		if (!actorProfile) {
			return;
		}

		await this.prisma.notification.deleteMany({
			where: {
				userId: input.recipientUserId,
				actorProfileId: actorProfile.id,
				targetProfileId: input.targetProfileId,
				OR: [
					{ type: NotificationType.INTEREST_DECLINED },
					{
						type: NotificationType.INTEREST_RECEIVED,
						OR: [
							{ title: { contains: 'Interest Denied', mode: 'insensitive' } },
							{ message: { contains: 'denied your interest', mode: 'insensitive' } },
						],
					},
				],
			},
		});
	}

	/** Notify candidate + creator (managed profile) when mutual INTEREST becomes a match. */
	async notifyMutualMatch(input: {
		actorUserId: string;
		actorProfileId: string;
		otherProfileId: string;
	}) {
		const profiles = await this.prisma.profile.findMany({
			where: { id: { in: [input.actorProfileId, input.otherProfileId] } },
			select: {
				id: true,
				candidateUserId: true,
				createdByUserId: true,
				candidateFullName: true,
				photos: {
					orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
					take: 1,
					select: { url: true },
				},
			},
		});
		const actorProfile = profiles.find((p) => p.id === input.actorProfileId);
		const otherProfile = profiles.find((p) => p.id === input.otherProfileId);
		if (!actorProfile || !otherProfile) return;

		const deliveries: Array<{
			recipientUserId: string;
			counterpart: {
				id: string;
				candidateFullName: string | null;
				photos?: Array<{ url: string | null }>;
			};
			targetProfileId: string;
		}> = [];

		for (const recipientUserId of this.profileOwnerUserIds(otherProfile)) {
			deliveries.push({
				recipientUserId,
				counterpart: actorProfile,
				targetProfileId: otherProfile.id,
			});
		}
		for (const recipientUserId of this.profileOwnerUserIds(actorProfile)) {
			deliveries.push({
				recipientUserId,
				counterpart: otherProfile,
				targetProfileId: actorProfile.id,
			});
		}

		const seen = new Set<string>();
		for (const delivery of deliveries) {
			if (seen.has(delivery.recipientUserId)) continue;
			seen.add(delivery.recipientUserId);

			const settings = await this.prisma.userSettings.findUnique({
				where: { userId: delivery.recipientUserId },
				select: { notifMatches: true },
			});
			if (settings && settings.notifMatches === false) continue;

			const actorName = delivery.counterpart.candidateFullName?.trim() || 'Someone';
			const content = this.buildNotificationContent(NotificationType.MUTUAL_MATCH, actorName);

			await this.prisma.notification.upsert({
				where: {
					userId_actorProfileId_targetProfileId_type: {
						userId: delivery.recipientUserId,
						actorProfileId: delivery.counterpart.id,
						targetProfileId: delivery.targetProfileId,
						type: NotificationType.MUTUAL_MATCH,
					},
				},
				create: {
					userId: delivery.recipientUserId,
					actorProfileId: delivery.counterpart.id,
					targetProfileId: delivery.targetProfileId,
					type: NotificationType.MUTUAL_MATCH,
					title: content.title,
					message: content.message,
				},
				update: {
					title: content.title,
					message: content.message,
					readAt: null,
					createdAt: new Date(),
				},
			});

			await this.pushNotificationsService.sendToUser({
				userId: delivery.recipientUserId,
				title: content.title,
				body: content.message,
				type: NotificationType.MUTUAL_MATCH,
				url: '/matches',
				preferenceKey: 'notifMatches',
				icon: this.actorPhotoUrl(delivery.counterpart),
				iconProfileId: delivery.counterpart.id,
			});

			await this.sendMutualMatchWhatsAppSafe({
				recipientUserId: delivery.recipientUserId,
				matchName: actorName,
			});

			this.notificationsGateway.server
				?.to(`user:${delivery.recipientUserId}`)
				.emit('notification:new', { type: NotificationType.MUTUAL_MATCH });
		}
	}

	/** Candidate-only: someone viewed your profile. */
	async notifyProfileViewed(input: {
		viewerUserId: string;
		targetProfileId: string;
		candidateUserId: string;
	}) {
		if (!input.candidateUserId || input.candidateUserId === input.viewerUserId) {
			return;
		}

		const [ownerSettings, viewerProfile] = await Promise.all([
			this.prisma.userSettings.findUnique({
				where: { userId: input.candidateUserId },
				select: { showWhoViewedProfile: true, notifProfileViews: true },
			}),
			this.findActorProfile(input.viewerUserId),
		]);

		if (ownerSettings && ownerSettings.showWhoViewedProfile === false) {
			return;
		}
		if (!viewerProfile) {
			return;
		}

		const viewerUser = await this.prisma.user.findUnique({
			where: { id: input.viewerUserId },
			select: { role: true },
		});
		const actorName = viewerProfile.candidateFullName?.trim() || 'Someone';
		const isFamily = viewerUser?.role === Role.CREATOR;
		const title = 'Profile viewed';
		const message = isFamily
			? `${actorName}'s family viewed your profile.`
			: `${actorName} viewed your profile.`;

		await this.prisma.notification.upsert({
			where: {
				userId_actorProfileId_targetProfileId_type: {
					userId: input.candidateUserId,
					actorProfileId: viewerProfile.id,
					targetProfileId: input.targetProfileId,
					type: NotificationType.PROFILE_VIEWED,
				},
			},
			create: {
				userId: input.candidateUserId,
				actorProfileId: viewerProfile.id,
				targetProfileId: input.targetProfileId,
				type: NotificationType.PROFILE_VIEWED,
				title,
				message,
			},
			update: {
				title,
				message,
				readAt: null,
				createdAt: new Date(),
			},
		});

		if (!ownerSettings || ownerSettings.notifProfileViews !== false) {
			await this.pushNotificationsService.sendToUser({
				userId: input.candidateUserId,
				title,
				body: message,
				type: NotificationType.PROFILE_VIEWED,
				url: '/matches?section=viewed',
				preferenceKey: 'notifProfileViews',
				icon: this.actorPhotoUrl(viewerProfile),
				iconProfileId: viewerProfile.id,
			});
		}

		this.notificationsGateway.server
			?.to(`user:${input.candidateUserId}`)
			.emit('notification:new', { type: NotificationType.PROFILE_VIEWED });
	}

	/** Candidate-only Aadhaar decision. */
	async notifyAadhaarDecision(input: {
		candidateUserId: string | null;
		approved: boolean;
		profileId: string;
	}) {
		if (!input.candidateUserId) return;

		const settings = await this.prisma.userSettings.findUnique({
			where: { userId: input.candidateUserId },
			select: { notifVerification: true },
		});
		if (settings && settings.notifVerification === false) return;

		const type = input.approved
			? NotificationType.AADHAAR_APPROVED
			: NotificationType.AADHAAR_REJECTED;
		const content = this.buildNotificationContent(type, 'Wani Connect');

		await this.createInboxNotification({
			userId: input.candidateUserId,
			type,
			title: content.title,
			message: content.message,
			targetProfileId: input.profileId,
			url: '/profile/verification',
			preferenceKey: 'notifVerification',
		});
	}

	/** Creator: candidate accepted invite. */
	async notifyCandidateJoined(input: {
		creatorUserId: string;
		candidateName: string;
		profileId: string;
	}) {
		const name = input.candidateName?.trim() || 'Your candidate';
		const content = this.buildNotificationContent(NotificationType.CANDIDATE_JOINED, name);

		await this.createInboxNotification({
			userId: input.creatorUserId,
			type: NotificationType.CANDIDATE_JOINED,
			title: content.title,
			message: content.message,
			targetProfileId: input.profileId,
			url: '/home',
		});
	}

	profileOwnerUserIds(profile: {
		candidateUserId?: string | null;
		createdByUserId?: string | null;
	}): string[] {
		const ids = new Set<string>();
		if (profile.candidateUserId) ids.add(profile.candidateUserId);
		if (profile.createdByUserId) ids.add(profile.createdByUserId);
		return [...ids];
	}

	async createChatMessageNotification(input: CreateChatMessageNotificationInput) {
		const recipientSettings = await this.prisma.userSettings.findUnique({
			where: { userId: input.recipientUserId },
			select: { notifMessages: true },
		});

		if (recipientSettings && !recipientSettings.notifMessages) {
			return null;
		}

		// LinkedIn-style: title is just the sender name (SW stacks message lines).
		const title = input.senderProfileName || 'New message';
		const message = input.previewText || 'Sent an attachment';
		const stacked = await this.getUnreadChatPushMessages({
			conversationId: input.conversationId,
			recipientUserId: input.recipientUserId,
			fallbackText: message,
		});

		const notification = await this.prisma.notification.create({
			data: {
				userId: input.recipientUserId,
				type: NotificationType.CHAT_MESSAGE,
				actorProfileId: input.senderProfileId,
				conversationId: input.conversationId,
				chatMessageId: input.messageId,
				title,
				message,
				readAt: null,
			},
		});

		const senderPhoto = await this.getProfilePhotoUrl(input.senderProfileId);

		await this.pushNotificationsService.sendToUser({
			userId: input.recipientUserId,
			title: notification.title,
			// Multi-line body so even an older SW shows stacked unread texts.
			body: stacked.texts.join('\n'),
			type: NotificationType.CHAT_MESSAGE,
			url: `/chat/${input.conversationId}`,
			preferenceKey: 'notifMessages',
			icon: senderPhoto,
			iconProfileId: input.senderProfileId,
			conversationId: input.conversationId,
			senderProfileId: input.senderProfileId,
			messages: stacked.messages,
		});

		this.notificationsGateway.server
			?.to(`user:${input.recipientUserId}`)
			.emit('notification:new', {
				type: NotificationType.CHAT_MESSAGE,
				conversationId: input.conversationId,
				previewText: message,
			});

		return notification;
	}

	/**
	 * Build chronological unread incoming previews for a chat push body.
	 * DB previewText is an opaque label ("Message"); decrypt ciphertext for real text.
	 */
	private async getUnreadChatPushMessages(input: {
		conversationId: string;
		recipientUserId: string;
		fallbackText: string;
	}): Promise<{
		texts: string[];
		messages: Array<{ id?: string; text: string; timestamp: number }>;
	}> {
		const fallback = String(input.fallbackText || '').trim() || 'Sent an attachment';
		try {
			const state = await this.prisma.chatParticipantState.findUnique({
				where: {
					conversationId_userId: {
						conversationId: input.conversationId,
						userId: input.recipientUserId,
					},
				},
				select: { lastReadMessageId: true },
			});

			let afterSentAt: Date | undefined;
			if (state?.lastReadMessageId) {
				const lastRead = await this.prisma.chatMessage.findUnique({
					where: { id: state.lastReadMessageId },
					select: { sentAt: true },
				});
				if (lastRead?.sentAt) afterSentAt = lastRead.sentAt;
			}

			const rows = await this.prisma.chatMessage.findMany({
				where: {
					conversationId: input.conversationId,
					deletedAt: null,
					senderUserId: { not: input.recipientUserId },
					...(afterSentAt ? { sentAt: { gt: afterSentAt } } : {}),
				},
				orderBy: { sentAt: 'desc' },
				take: 5,
				select: {
					id: true,
					conversationId: true,
					messageType: true,
					previewText: true,
					ciphertext: true,
					iv: true,
					authTag: true,
					keyVersion: true,
					sentAt: true,
					attachments: { select: { mimeType: true } },
				},
			});

			const messages = rows
				.reverse()
				.map((row) => ({
					id: row.id,
					text: this.pushPreviewFromEncryptedMessage(row),
					timestamp: row.sentAt.getTime(),
				}))
				.filter((row) => row.text);

			if (messages.length === 0) {
				return {
					texts: [fallback],
					messages: [{ text: fallback, timestamp: Date.now() }],
				};
			}

			return {
				texts: messages.map((row) => row.text),
				messages,
			};
		} catch (error) {
			this.logger.warn(
				`Failed to stack chat push previews for ${input.conversationId}: ${
					error instanceof Error ? error.message : String(error)
				}`,
			);
			return {
				texts: [fallback],
				messages: [{ text: fallback, timestamp: Date.now() }],
			};
		}
	}

	/** Match chat list previews: decrypt at read time; never trust opaque DB labels for pushes. */
	private pushPreviewFromEncryptedMessage(message: {
		id?: string;
		conversationId: string;
		messageType?: ChatMessageType | string | null;
		previewText?: string | null;
		ciphertext?: string | null;
		iv?: string | null;
		authTag?: string | null;
		keyVersion?: string | null;
		attachments?: Array<{ mimeType?: string | null }>;
	}): string {
		const attachments = message.attachments || [];
		const type = message.messageType;
		if (
			type === ChatMessageType.IMAGE
			|| (attachments.length > 0 && attachments.every((item) => String(item.mimeType || '').startsWith('image/')))
		) {
			return attachments.length > 1 ? `${attachments.length} photos` : SAFE_PREVIEW_PHOTO;
		}
		if (type === ChatMessageType.DOCUMENT || attachments.length > 0) {
			return attachments.length > 1 ? `${attachments.length} attachments` : SAFE_PREVIEW_DOCUMENT;
		}

		const stored = String(message.previewText || '').trim();
		if (stored === SAFE_PREVIEW_DELETED) return SAFE_PREVIEW_DELETED;

		let plain = '';
		if (message.ciphertext && message.iv && message.authTag) {
			try {
				plain = this.chatCryptoService.decrypt(
					{
						ciphertext: message.ciphertext,
						iv: message.iv,
						authTag: message.authTag,
						keyVersion: message.keyVersion,
					},
					`chat:${message.conversationId}`,
				);
			} catch {
				plain = '';
			}
		}

		const normalized = String(plain || '').replace(/\s+/g, ' ').trim();
		if (normalized && normalized !== '[attachment]') {
			return normalized.length <= 120
				? normalized
				: `${normalized.slice(0, 119)}…`;
		}

		if (
			stored
			&& stored !== SAFE_PREVIEW_MESSAGE
			&& stored !== SAFE_PREVIEW_PHOTO
			&& stored !== SAFE_PREVIEW_DOCUMENT
		) {
			return stored;
		}

		return 'Sent an attachment';
	}

	/**
	 * Generic inbox write used by community / system flows.
	 * Creates (or refreshes) a row, then emits socket + optional push.
	 */
	async createInboxNotification(input: {
		userId: string;
		type: NotificationType;
		title: string;
		message: string;
		actorProfileId?: string | null;
		targetProfileId?: string | null;
		url?: string;
		preferenceKey?: 'notifMatches' | 'notifMessages' | 'notifProfileViews' | 'notifInterests' | 'notifVerification';
	}) {
		const actorProfileId = input.actorProfileId ?? null;
		const targetProfileId = input.targetProfileId ?? null;

		let notification;
		if (actorProfileId && targetProfileId) {
			notification = await this.prisma.notification.upsert({
				where: {
					userId_actorProfileId_targetProfileId_type: {
						userId: input.userId,
						actorProfileId,
						targetProfileId,
						type: input.type,
					},
				},
				create: {
					userId: input.userId,
					type: input.type,
					actorProfileId,
					targetProfileId,
					title: input.title,
					message: input.message,
					readAt: null,
				},
				update: {
					title: input.title,
					message: input.message,
					readAt: null,
					createdAt: new Date(),
				},
			});
		} else {
			notification = await this.prisma.notification.create({
				data: {
					userId: input.userId,
					type: input.type,
					actorProfileId,
					targetProfileId,
					title: input.title,
					message: input.message,
					readAt: null,
				},
			});
		}

		const actorPhoto = await this.getProfilePhotoUrl(actorProfileId);

		await this.pushNotificationsService.sendToUser({
			userId: input.userId,
			title: input.title,
			body: input.message,
			type: input.type,
			url: input.url || '/notifications',
			preferenceKey: input.preferenceKey,
			icon: actorPhoto,
			iconProfileId: actorProfileId,
		});

		this.notificationsGateway.server
			?.to(`user:${input.userId}`)
			.emit('notification:new', { type: input.type });

		return notification;
	}

	private async findActorProfile(actorUserId: string) {
		const select = {
			id: true,
			candidateFullName: true,
			photos: {
				orderBy: [{ isPrimary: 'desc' as const }, { sortOrder: 'asc' as const }],
				take: 1,
				select: { url: true },
			},
		};

		const selfProfile = await this.prisma.profile.findFirst({
			where: { candidateUserId: actorUserId },
			orderBy: { createdAt: 'desc' },
			select,
		});
		if (selfProfile) {
			return selfProfile;
		}

		return this.prisma.profile.findFirst({
			where: { createdByUserId: actorUserId },
			orderBy: { createdAt: 'desc' },
			select,
		});
	}

	private actorPhotoUrl(profile?: {
		photos?: Array<{ url: string | null }> | null;
	} | null): string | null {
		const url = profile?.photos?.[0]?.url;
		return typeof url === 'string' && url.trim() ? url.trim() : null;
	}

	private async getProfilePhotoUrl(profileId?: string | null): Promise<string | null> {
		if (!profileId) return null;
		const photo = await this.prisma.profilePhoto.findFirst({
			where: { profileId },
			orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
			select: { url: true, storageKey: true },
		});
		const url = photo?.url;
		if (typeof url === 'string' && url.trim()) return url.trim();
		const key = photo?.storageKey?.trim();
		const base = String(process.env.S3_PUBLIC_BASE_URL || '').replace(/\/$/, '');
		if (key && base) return `${base}/${key.replace(/^\//, '')}`;
		return null;
	}

	/**
	 * Public 192px JPEG for OS push large-icons.
	 * Multi‑MB CloudFront originals often fail to load in Android notification trays
	 * (letter avatar fallback). Cuid profile ids keep this unguessable enough for push.
	 */
	async getPushAvatarJpeg(profileIdRaw: string): Promise<Buffer | null> {
		const profileId = String(profileIdRaw || '').replace(/\.jpe?g$/i, '').trim();
		if (!profileId || profileId.length < 8 || profileId.length > 64) return null;

		const sourceUrl = await this.getProfilePhotoUrl(profileId);
		if (!sourceUrl || !/^https?:\/\//i.test(sourceUrl)) return null;

		try {
			const sharp = (await import('sharp')).default;
			const upstream = await fetch(sourceUrl, {
				redirect: 'follow',
				signal: AbortSignal.timeout(12_000),
			});
			if (!upstream.ok) return null;
			const input = Buffer.from(await upstream.arrayBuffer());
			if (!input.length || input.length > 12 * 1024 * 1024) return null;
			return sharp(input)
				.rotate()
				.resize(192, 192, { fit: 'cover', position: 'attention' })
				.jpeg({ quality: 82, mozjpeg: true })
				.toBuffer();
		} catch (error: any) {
			this.logger.warn(
				`push-avatar failed for ${profileId}: ${error?.message || 'unknown error'}`,
			);
			return null;
		}
	}

	private buildNotificationContent(
		type: NotificationType,
		actorName: string,
		options: { interestSenderKind?: InterestSenderKind } = {},
	) {
		switch (type) {
			case NotificationType.CHAT_MESSAGE:
				return {
					title: 'New Message',
					message: `${actorName} sent you a message.`,
				};
			case NotificationType.PROFILE_VIEWED:
				return {
					title: 'Profile viewed',
					message: `${actorName} viewed your profile.`,
				};
			case NotificationType.MUTUAL_MATCH:
				return {
					title: "It's a match",
					message: `You and ${actorName} both showed interest. Say hello.`,
				};
			case NotificationType.INTEREST_DECLINED:
				return {
					title: 'Interest declined',
					message: `${actorName} declined your interest.`,
				};
			case NotificationType.AADHAAR_APPROVED:
				return {
					title: 'Verification approved',
					message: 'Your selfie verification was approved. Your Verified badge is active.',
				};
			case NotificationType.AADHAAR_REJECTED:
				return {
					title: 'Verification needs changes',
					message: 'Your selfie verification was not approved. Please review and resubmit a clear selfie.',
				};
			case NotificationType.CANDIDATE_JOINED:
				return {
					title: 'Candidate joined',
					message: `${actorName} accepted your invite and joined Wani Connect.`,
				};
			case NotificationType.PROFILE_SHORTLISTED:
				return {
					title: 'Profile Shortlisted',
					message: `${actorName} shortlisted your profile. Check whether you want to connect.`,
				};
			case NotificationType.INTEREST_RECEIVED:
			default:
				if (options.interestSenderKind === 'family') {
					return {
						title: 'New Interest Received',
						message: `${actorName}'s family sent you an interest. Review the profile and respond.`,
					};
				}
				return {
					title: 'New Interest Received',
					message: `${actorName} sent you an interest. Review the profile and respond.`,
				};
		}
	}

	private mapInteractionType(type: InteractionType) {
		switch (type) {
			case InteractionType.INTEREST:
				return NotificationType.INTEREST_RECEIVED;
			default:
				return null;
		}
	}

	private toNotificationItem(notification: {
		id: string;
		type: NotificationType;
		title: string;
		message: string;
		conversationId?: string | null;
		chatMessageId?: string | null;
		readAt: Date | null;
		createdAt: Date;
		actorProfile: {
			id: string;
			candidateFullName: string | null;
			photos: Array<{ url: string | null }>;
		} | null;
	}) {
		const actorName = notification.actorProfile?.candidateFullName?.trim() || 'Someone';
		const actorPhoto = notification.actorProfile?.photos?.[0]?.url || null;
		const isDeniedInterest =
			notification.type === NotificationType.INTEREST_DECLINED
			|| (
				notification.type === NotificationType.INTEREST_RECEIVED
				&& (
					notification.title.toLowerCase().includes('interest denied')
					|| notification.title.toLowerCase().includes('interest declined')
					|| notification.message.toLowerCase().includes('denied your interest')
					|| notification.message.toLowerCase().includes('declined your interest')
				)
			);

		const communityReviewTypes = new Set<NotificationType>([
			NotificationType.EDIT_PERMISSION_REQUEST,
			NotificationType.ADOPT_REQUEST,
			NotificationType.INTRO_PROPOSAL,
		]);

		let action:
			| { kind: 'conversation'; label: string; conversationId: string; messageId?: string | null }
			| { kind: 'profile'; label: string; profileId: string; profileName: string }
			| { kind: 'settings'; label: string }
			| { kind: 'search'; label: string };

		if (notification.conversationId) {
			action = {
				kind: 'conversation',
				label: 'Open chat',
				conversationId: notification.conversationId,
				messageId: notification.chatMessageId,
			};
		} else if (communityReviewTypes.has(notification.type)) {
			action = {
				kind: 'settings',
				label: 'Review in Settings',
			};
		} else if (notification.type === NotificationType.INTRO_UPDATE && notification.actorProfile) {
			action = {
				kind: 'profile',
				label: 'View profile',
				profileId: notification.actorProfile.id,
				profileName: actorName,
			};
		} else if (notification.actorProfile) {
			action = {
				kind: 'profile',
				label: isDeniedInterest ? 'View profile' : 'View profile',
				profileId: notification.actorProfile.id,
				profileName: actorName,
			};
		} else {
			action = {
				kind: 'search',
				label: 'Open Discover',
			};
		}

		return {
			id: notification.id,
			type: notification.type,
			title: notification.title,
			message: notification.message,
			createdAt: notification.createdAt,
			unread: !notification.readAt,
			actor: notification.actorProfile
				? {
						profileId: notification.actorProfile.id,
						name: actorName,
						photo: actorPhoto,
					}
				: null,
			action,
		};
	}

	private welcomeFirstName(fullName?: string | null): string {
		return String(fullName || '').trim().split(/\s+/)[0] || 'there';
	}

	/** Fire-and-forget WhatsApp for interest received. Never block inbox/push. */
	private async sendInterestReceivedWhatsAppSafe(input: {
		recipientUserId: string;
		senderName: string;
	}) {
		try {
			const user = await this.prisma.user.findUnique({
				where: { id: input.recipientUserId },
				select: {
					phone: true,
					phoneCountryCode: true,
					phoneVerified: true,
					firstName: true,
					fullName: true,
				},
			});
			const phone = String(user?.phone || '').replace(/\D/g, '');
			if (!user || !phone) {
				this.logger.warn(
					`WhatsApp interest received skipped user=${input.recipientUserId}: missing phone`,
				);
				return;
			}
			if (!user.phoneVerified) {
				this.logger.warn(
					`WhatsApp interest received skipped user=${input.recipientUserId}: phone not verified`,
				);
				return;
			}

			const toE164 = this.whatsAppService.buildE164(
				user.phoneCountryCode || '91',
				phone,
			);
			await this.whatsAppService.sendInterestReceived({
				toE164,
				firstName: this.welcomeFirstName(user.firstName || user.fullName),
				senderName: this.welcomeFirstName(input.senderName),
				appPath: 'notifications',
			});
		} catch (err) {
			this.logger.warn(
				`WhatsApp interest received failed for user=${input.recipientUserId}: ${(err as Error)?.message || err}`,
			);
		}
	}

	/** Fire-and-forget WhatsApp for mutual match. Never block inbox/push. */
	private async sendMutualMatchWhatsAppSafe(input: {
		recipientUserId: string;
		matchName: string;
	}) {
		try {
			const user = await this.prisma.user.findUnique({
				where: { id: input.recipientUserId },
				select: {
					phone: true,
					phoneCountryCode: true,
					phoneVerified: true,
					firstName: true,
					fullName: true,
				},
			});
			const phone = String(user?.phone || '').replace(/\D/g, '');
			if (!user || !phone) {
				this.logger.warn(
					`WhatsApp mutual match skipped user=${input.recipientUserId}: missing phone`,
				);
				return;
			}
			if (!user.phoneVerified) {
				this.logger.warn(
					`WhatsApp mutual match skipped user=${input.recipientUserId}: phone not verified`,
				);
				return;
			}

			const toE164 = this.whatsAppService.buildE164(
				user.phoneCountryCode || '91',
				phone,
			);
			await this.whatsAppService.sendMutualMatch({
				toE164,
				firstName: this.welcomeFirstName(user.firstName || user.fullName),
				matchName: this.welcomeFirstName(input.matchName),
				appPath: 'matches',
			});
		} catch (err) {
			this.logger.warn(
				`WhatsApp mutual match failed for user=${input.recipientUserId}: ${(err as Error)?.message || err}`,
			);
		}
	}
}
