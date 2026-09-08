import { NotificationType } from '../src/prisma/client';
import {
  PushNotificationsService,
  compactPushPayloadObject,
} from '../src/notifications/push-notifications.service';
jest.mock('web-push', () => ({
	setVapidDetails: jest.fn(),
	sendNotification: jest.fn().mockResolvedValue(undefined),
}));

const webpush = require('web-push');

function buildFcmMock(overrides: Record<string, unknown> = {}) {
	return {
		isConfigured: jest.fn().mockReturnValue(false),
		sendToUser: jest.fn().mockResolvedValue(undefined),
		saveToken: jest.fn(),
		removeToken: jest.fn(),
		countTokensForUser: jest.fn().mockResolvedValue(0),
		...overrides,
	};
}

describe('PushNotificationsService', () => {
	const originalEnv = { ...process.env };

	afterEach(() => {
		process.env = { ...originalEnv };
		jest.clearAllMocks();
	});

	function buildPrisma(overrides: Record<string, unknown> = {}) {
		return {
			pushSubscription: {
				findMany: jest.fn().mockResolvedValue([
					{
						endpoint: 'https://push.example/sub',
						p256dh: 'p256',
						auth: 'auth',
					},
				]),
				upsert: jest.fn(),
				deleteMany: jest.fn(),
			},
			userSettings: {
				findUnique: jest.fn().mockResolvedValue({
					notifMatches: true,
					notifMessages: true,
					notifProfileViews: true,
					notifInterests: true,
					notifVerification: true,
					notifSounds: true,
					...((overrides.settings as object) || {}),
				}),
			},
			...overrides,
		};
	}

	it('isConfigured is false when VAPID keys are missing', () => {
		delete process.env.PUSH_VAPID_PUBLIC_KEY;
		delete process.env.PUSH_VAPID_PRIVATE_KEY;
		delete process.env.VAPID_PUBLIC_KEY;
		delete process.env.VAPID_PRIVATE_KEY;

		const service = new PushNotificationsService(buildPrisma() as any, buildFcmMock() as any);
		expect(service.isConfigured()).toBe(false);
		expect(service.getPublicKey()).toBeNull();
	});

	it('accepts VAPID_* aliases', () => {
		delete process.env.PUSH_VAPID_PUBLIC_KEY;
		delete process.env.PUSH_VAPID_PRIVATE_KEY;
		process.env.VAPID_PUBLIC_KEY = 'pub-alias';
		process.env.VAPID_PRIVATE_KEY = 'priv-alias';

		const service = new PushNotificationsService(buildPrisma() as any, buildFcmMock() as any);
		expect(service.isConfigured()).toBe(true);
		expect(service.getPublicKey()).toBe('pub-alias');
		expect(webpush.setVapidDetails).toHaveBeenCalled();
	});

	it('skips send when preferenceKey is disabled', async () => {
		process.env.PUSH_VAPID_PUBLIC_KEY = 'pub';
		process.env.PUSH_VAPID_PRIVATE_KEY = 'priv';

		const prisma = buildPrisma({
			settings: { notifInterests: false },
		});
		// rebuild settings mock properly
		(prisma.userSettings.findUnique as jest.Mock).mockResolvedValue({
			notifMatches: true,
			notifMessages: true,
			notifProfileViews: true,
			notifInterests: false,
			notifVerification: true,
			notifSounds: true,
		});

		const service = new PushNotificationsService(prisma as any, buildFcmMock() as any);
		await service.sendToUser({
			userId: 'u1',
			title: 'Interest',
			body: 'Hello',
			type: NotificationType.INTEREST_RECEIVED,
			preferenceKey: 'notifInterests',
		});

		expect(webpush.sendNotification).not.toHaveBeenCalled();
	});

	it('sends when configured and preference allows', async () => {
		process.env.PUSH_VAPID_PUBLIC_KEY = 'pub';
		process.env.PUSH_VAPID_PRIVATE_KEY = 'priv';

		const prisma = buildPrisma();
		const service = new PushNotificationsService(prisma as any, buildFcmMock() as any);
		await service.sendToUser({
			userId: 'u1',
			title: 'Match',
			body: 'It is a match',
			type: NotificationType.MUTUAL_MATCH,
			preferenceKey: 'notifMatches',
			url: '/matches',
		});

		expect(webpush.sendNotification).toHaveBeenCalledWith(
			expect.objectContaining({
				endpoint: 'https://push.example/sub',
			}),
			expect.stringContaining('It is a match'),
		);
	});

	it('does not send when VAPID is disabled even with subscriptions', async () => {
		delete process.env.PUSH_VAPID_PUBLIC_KEY;
		delete process.env.PUSH_VAPID_PRIVATE_KEY;
		delete process.env.VAPID_PUBLIC_KEY;
		delete process.env.VAPID_PRIVATE_KEY;

		const prisma = buildPrisma();
		const service = new PushNotificationsService(prisma as any, buildFcmMock() as any);
		await service.sendToUser({
			userId: 'u1',
			title: 'Hello',
			body: 'World',
			type: NotificationType.CHAT_MESSAGE,
			preferenceKey: 'notifMessages',
		});

		expect(webpush.sendNotification).not.toHaveBeenCalled();
	});
});

describe('compactPushPayloadObject', () => {
	it('keeps small chat payloads unchanged', () => {
		const input = {
			title: 'Priya',
			body: 'Hello',
			type: NotificationType.CHAT_MESSAGE,
			url: '/chat/abc',
			icon: 'https://waniconnect.com/app_logo.png',
			brandIcon: 'https://waniconnect.com/app_logo.png',
			badge: 'https://waniconnect.com/icons/notification-badge-96.png',
			playSound: true,
			timestamp: Date.now(),
			conversationId: 'abc',
			senderProfileId: 'p1',
			messages: [{ text: 'Hello', timestamp: Date.now() }],
		};

		const compact = compactPushPayloadObject(input);
		expect(compact.body).toBe('Hello');
		expect(compact.messages).toHaveLength(1);
	});

	it('drops stacked messages when payload exceeds provider limits', () => {
		const input = {
			title: 'Priya',
			body: Array.from({ length: 5 }, (_, i) => `Line ${i + 1}: ${'x'.repeat(400)}`).join('\n'),
			type: NotificationType.CHAT_MESSAGE,
			url: '/chat/abc',
			icon: 'https://waniconnect.com/app_logo.png',
			brandIcon: 'https://waniconnect.com/app_logo.png',
			badge: 'https://waniconnect.com/icons/notification-badge-96.png',
			playSound: true,
			timestamp: Date.now(),
			conversationId: 'abc',
			senderProfileId: 'p1',
			messages: Array.from({ length: 5 }, (_, i) => ({
				text: `Line ${i + 1}: ${'x'.repeat(400)}`,
				timestamp: Date.now() - i,
			})),
		};

		const compact = compactPushPayloadObject(input);
		expect(Buffer.byteLength(JSON.stringify(compact), 'utf8')).toBeLessThanOrEqual(3800);
		expect(compact.messages?.length || 0).toBeLessThanOrEqual(3);
	});
});
