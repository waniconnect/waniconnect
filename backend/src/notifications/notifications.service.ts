import { Injectable, NotFoundException } from '@nestjs/common';
import { InteractionType, NotificationType, Prisma } from '../prisma/client';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { PrismaService } from '../prisma/prisma.service';
import { RemovePushSubscriptionDto } from './dto/remove-push-subscription.dto';
import { SavePushSubscriptionDto } from './dto/save-push-subscription.dto';
import { NotificationsGateway } from './notifications.gateway';
import { PushNotificationsService } from './push-notifications.service';
import {
	interestSenderKindFromRole,
	type InterestSenderKind,
} from '../interactions/interaction-identity.util';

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
	constructor(
		private readonly prisma: PrismaService,
		private readonly pushNotificationsService: PushNotificationsService,
		private readonly notificationsGateway: NotificationsGateway,
	) {}

	getPushPublicKey() {
		return {
			publicKey: this.pushNotificationsService.getPublicKey(),
			enabled: this.pushNotificationsService.isConfigured(),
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

	async getNotifications(user: AuthenticatedUser, limit?: number) {
		const take = Math.min(Math.max(limit || 50, 1), 100);

		const [notifications, unreadCount] = await Promise.all([
			this.prisma.notification.findMany({
				where: { userId: user.userId },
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
				where: { userId: user.userId, readAt: null },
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
		});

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
		const content = this.buildInterestDeniedContent(actorName);

		await this.prisma.notification.upsert({
			where: {
				userId_actorProfileId_targetProfileId_type: {
					userId: input.recipientUserId,
					actorProfileId: actorProfile.id,
					targetProfileId: input.targetProfileId,
					type: NotificationType.INTEREST_RECEIVED,
				},
			},
			create: {
				userId: input.recipientUserId,
				actorProfileId: actorProfile.id,
				targetProfileId: input.targetProfileId,
				type: NotificationType.INTEREST_RECEIVED,
				title: content.title,
				message: content.message,
			},
			update: {
				title: content.title,
				message: content.message,
				readAt: null,
			},
		});

		await this.pushNotificationsService.sendToUser({
			userId: input.recipientUserId,
			title: content.title,
			body: content.message,
			type: NotificationType.INTEREST_RECEIVED,
			url: '/notifications',
			preferenceKey: 'notifInterests',
		});

		this.notificationsGateway.server
			?.to(`user:${input.recipientUserId}`)
			.emit('notification:new', { type: NotificationType.INTEREST_RECEIVED });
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
				type: NotificationType.INTEREST_RECEIVED,
				title: 'Interest Denied',
			},
		});
	}

	async createChatMessageNotification(input: CreateChatMessageNotificationInput) {
		const recipientSettings = await this.prisma.userSettings.findUnique({
			where: { userId: input.recipientUserId },
			select: { notifMessages: true },
		});

		if (recipientSettings && !recipientSettings.notifMessages) {
			return null;
		}

		const title = `New message from ${input.senderProfileName}`;
		const message = input.previewText || 'Sent an attachment';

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

		await this.pushNotificationsService.sendToUser({
			userId: input.recipientUserId,
			title: notification.title,
			body: notification.message,
			type: NotificationType.CHAT_MESSAGE,
			url: `/chat/${input.conversationId}`,
			preferenceKey: 'notifMessages',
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
		preferenceKey?: 'notifMatches' | 'notifMessages' | 'notifProfileViews' | 'notifInterests';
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

		await this.pushNotificationsService.sendToUser({
			userId: input.userId,
			title: input.title,
			body: input.message,
			type: input.type,
			url: input.url || '/notifications',
			preferenceKey: input.preferenceKey,
		});

		this.notificationsGateway.server
			?.to(`user:${input.userId}`)
			.emit('notification:new', { type: input.type });

		return notification;
	}

	private async findActorProfile(actorUserId: string) {
		const selfProfile = await this.prisma.profile.findFirst({
			where: { candidateUserId: actorUserId },
			orderBy: { createdAt: 'desc' },
			select: {
				id: true,
				candidateFullName: true,
			},
		});
		if (selfProfile) {
			return selfProfile;
		}

		return this.prisma.profile.findFirst({
			where: { createdByUserId: actorUserId },
			orderBy: { createdAt: 'desc' },
			select: {
				id: true,
				candidateFullName: true,
			},
		});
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

	private buildInterestDeniedContent(actorName: string) {
		return {
			title: `Interest Denied by ${actorName}`,
			message: `${actorName} denied your interest request.`,
		};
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
			notification.type === NotificationType.INTEREST_RECEIVED
			&& (
				notification.title.toLowerCase().includes('interest denied')
				|| notification.message.toLowerCase().includes('denied your interest')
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
}
