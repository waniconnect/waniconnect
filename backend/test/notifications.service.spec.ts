import { NotificationType, Role } from '../src/prisma/client';
import { NotificationsService } from '../src/notifications/notifications.service';

function createService() {
	const prisma = {
		userSettings: {
			findUnique: jest.fn(),
		},
		profile: {
			findFirst: jest.fn(),
			findMany: jest.fn(),
		},
		user: {
			findUnique: jest.fn(),
		},
		notification: {
			upsert: jest.fn().mockResolvedValue({ id: 'n1' }),
			create: jest.fn().mockResolvedValue({ id: 'n1', title: 't', message: 'm' }),
			deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
		},
	};

	const pushNotificationsService = {
		sendToUser: jest.fn().mockResolvedValue(undefined),
	};

	const fcmPushService = {};

	const notificationsGateway = {
		server: {
			to: jest.fn().mockReturnValue({
				emit: jest.fn(),
			}),
		},
	};

	const chatCryptoService = {};

	const whatsAppService = {
		buildE164: jest.fn((cc: string, phone: string) => `${cc}${phone}`.replace(/\D/g, '')),
		sendInterestReceived: jest.fn().mockResolvedValue({ usedDevBypass: false }),
		sendMutualMatch: jest.fn().mockResolvedValue({ usedDevBypass: false }),
	};

	const service = new NotificationsService(
		prisma as any,
		pushNotificationsService as any,
		fcmPushService as any,
		notificationsGateway as any,
		chatCryptoService as any,
		whatsAppService as any,
	);

	return {
		service,
		prisma,
		pushNotificationsService,
		notificationsGateway,
		whatsAppService,
	};
}

describe('NotificationsService catalog producers', () => {
	it('profileOwnerUserIds returns unique candidate + creator ids', () => {
		const { service } = createService();
		expect(
			service.profileOwnerUserIds({
				candidateUserId: 'c1',
				createdByUserId: 'cr1',
			}).sort(),
		).toEqual(['c1', 'cr1']);
		expect(
			service.profileOwnerUserIds({
				candidateUserId: 'same',
				createdByUserId: 'same',
			}),
		).toEqual(['same']);
	});

	it('skips interest denied when notifInterests is off', async () => {
		const { service, prisma, pushNotificationsService } = createService();
		prisma.userSettings.findUnique.mockResolvedValue({ notifInterests: false });
		prisma.profile.findFirst.mockResolvedValue({ id: 'ap1', candidateFullName: 'Asha' });

		await service.createInterestDeniedNotification({
			actor: { userId: 'actor-1', role: Role.CANDIDATE } as any,
			recipientUserId: 'recv-1',
			targetProfileId: 'tp1',
		});

		expect(prisma.notification.upsert).not.toHaveBeenCalled();
		expect(pushNotificationsService.sendToUser).not.toHaveBeenCalled();
	});

	it('writes INTEREST_DECLINED and pushes with notifInterests', async () => {
		const { service, prisma, pushNotificationsService } = createService();
		prisma.userSettings.findUnique.mockResolvedValue({ notifInterests: true });
		prisma.profile.findFirst.mockResolvedValue({ id: 'ap1', candidateFullName: 'Asha' });

		await service.createInterestDeniedNotification({
			actor: { userId: 'actor-1', role: Role.CANDIDATE } as any,
			recipientUserId: 'recv-1',
			targetProfileId: 'tp1',
		});

		expect(prisma.notification.deleteMany).toHaveBeenCalled();
		expect(prisma.notification.upsert).toHaveBeenCalledWith(
			expect.objectContaining({
				create: expect.objectContaining({
					type: NotificationType.INTEREST_DECLINED,
					userId: 'recv-1',
				}),
			}),
		);
		expect(pushNotificationsService.sendToUser).toHaveBeenCalledWith(
			expect.objectContaining({
				type: NotificationType.INTEREST_DECLINED,
				preferenceKey: 'notifInterests',
				userId: 'recv-1',
			}),
		);
	});

	it('skips profile viewed when owner showWhoViewedProfile is off', async () => {
		const { service, prisma, pushNotificationsService } = createService();
		prisma.userSettings.findUnique.mockResolvedValue({
			showWhoViewedProfile: false,
			notifProfileViews: true,
		});
		prisma.profile.findFirst.mockResolvedValue({ id: 'vp1', candidateFullName: 'Vikram' });

		await service.notifyProfileViewed({
			viewerUserId: 'viewer-1',
			targetProfileId: 'tp1',
			candidateUserId: 'cand-1',
		});

		expect(prisma.notification.upsert).not.toHaveBeenCalled();
		expect(pushNotificationsService.sendToUser).not.toHaveBeenCalled();
	});

	it('creates PROFILE_VIEWED inbox and respects notifProfileViews for push', async () => {
		const { service, prisma, pushNotificationsService } = createService();
		prisma.userSettings.findUnique.mockResolvedValue({
			showWhoViewedProfile: true,
			notifProfileViews: false,
		});
		prisma.profile.findFirst.mockResolvedValue({ id: 'vp1', candidateFullName: 'Vikram' });
		prisma.user.findUnique.mockResolvedValue({ role: Role.CANDIDATE });

		await service.notifyProfileViewed({
			viewerUserId: 'viewer-1',
			targetProfileId: 'tp1',
			candidateUserId: 'cand-1',
		});

		expect(prisma.notification.upsert).toHaveBeenCalledWith(
			expect.objectContaining({
				create: expect.objectContaining({
					type: NotificationType.PROFILE_VIEWED,
					userId: 'cand-1',
				}),
			}),
		);
		expect(pushNotificationsService.sendToUser).not.toHaveBeenCalled();
	});

	it('pushes PROFILE_VIEWED when notifProfileViews is on', async () => {
		const { service, prisma, pushNotificationsService } = createService();
		prisma.userSettings.findUnique.mockResolvedValue({
			showWhoViewedProfile: true,
			notifProfileViews: true,
		});
		prisma.profile.findFirst.mockResolvedValue({ id: 'vp1', candidateFullName: 'Vikram' });
		prisma.user.findUnique.mockResolvedValue({ role: Role.CREATOR });

		await service.notifyProfileViewed({
			viewerUserId: 'viewer-1',
			targetProfileId: 'tp1',
			candidateUserId: 'cand-1',
		});

		expect(pushNotificationsService.sendToUser).toHaveBeenCalledWith(
			expect.objectContaining({
				type: NotificationType.PROFILE_VIEWED,
				preferenceKey: 'notifProfileViews',
				body: expect.stringContaining("family viewed"),
			}),
		);
	});

	it('skips Aadhaar notify when notifVerification is off', async () => {
		const { service, prisma, pushNotificationsService } = createService();
		prisma.userSettings.findUnique.mockResolvedValue({ notifVerification: false });

		await service.notifyAadhaarDecision({
			candidateUserId: 'cand-1',
			approved: true,
			profileId: 'p1',
		});

		expect(prisma.notification.create).not.toHaveBeenCalled();
		expect(prisma.notification.upsert).not.toHaveBeenCalled();
		expect(pushNotificationsService.sendToUser).not.toHaveBeenCalled();
	});

	it('notifies AADHAAR_APPROVED for candidate only', async () => {
		const { service, prisma, pushNotificationsService } = createService();
		prisma.userSettings.findUnique.mockResolvedValue({ notifVerification: true });

		await service.notifyAadhaarDecision({
			candidateUserId: 'cand-1',
			approved: true,
			profileId: 'p1',
		});

		expect(prisma.notification.create).toHaveBeenCalledWith(
			expect.objectContaining({
				data: expect.objectContaining({
					type: NotificationType.AADHAAR_APPROVED,
					userId: 'cand-1',
				}),
			}),
		);
		expect(pushNotificationsService.sendToUser).toHaveBeenCalledWith(
			expect.objectContaining({
				type: NotificationType.AADHAAR_APPROVED,
				preferenceKey: 'notifVerification',
			}),
		);
	});

	it('notifies creator on candidate joined', async () => {
		const { service, prisma, pushNotificationsService } = createService();

		await service.notifyCandidateJoined({
			creatorUserId: 'cre-1',
			candidateName: 'Priya',
			profileId: 'p1',
		});

		expect(prisma.notification.create).toHaveBeenCalledWith(
			expect.objectContaining({
				data: expect.objectContaining({
					type: NotificationType.CANDIDATE_JOINED,
					userId: 'cre-1',
				}),
			}),
		);
		expect(pushNotificationsService.sendToUser).toHaveBeenCalledWith(
			expect.objectContaining({
				type: NotificationType.CANDIDATE_JOINED,
				userId: 'cre-1',
			}),
		);
	});

	it('skips mutual match recipients with notifMatches off', async () => {
		const { service, prisma, pushNotificationsService, whatsAppService } = createService();
		prisma.profile.findMany.mockResolvedValue([
			{
				id: 'ap1',
				candidateUserId: 'cand-a',
				createdByUserId: 'cre-a',
				candidateFullName: 'Asha',
			},
			{
				id: 'bp1',
				candidateUserId: 'cand-b',
				createdByUserId: 'cre-b',
				candidateFullName: 'Bala',
			},
		]);
		prisma.userSettings.findUnique.mockResolvedValue({ notifMatches: false });

		await service.notifyMutualMatch({
			actorUserId: 'cand-a',
			actorProfileId: 'ap1',
			otherProfileId: 'bp1',
		});

		expect(prisma.notification.upsert).not.toHaveBeenCalled();
		expect(pushNotificationsService.sendToUser).not.toHaveBeenCalled();
		expect(whatsAppService.sendMutualMatch).not.toHaveBeenCalled();
	});

	it('sends interest_received WhatsApp after INTEREST inbox/push', async () => {
		const { service, prisma, pushNotificationsService, whatsAppService } = createService();
		prisma.userSettings.findUnique.mockResolvedValue({ notifInterests: true });
		prisma.profile.findFirst.mockResolvedValue({
			id: 'ap1',
			candidateFullName: 'Rohan Sharma',
			photos: [],
		});
		prisma.user.findUnique.mockResolvedValue({
			phone: '9999900001',
			phoneCountryCode: '91',
			phoneVerified: true,
			firstName: 'Priya',
			fullName: 'Priya Wani',
		});

		await service.syncInteractionNotification({
			actor: { userId: 'actor-1', role: Role.CANDIDATE } as any,
			recipientUserId: 'recv-1',
			targetProfileId: 'tp1',
			type: 'INTEREST' as any,
		});

		expect(pushNotificationsService.sendToUser).toHaveBeenCalled();
		expect(whatsAppService.sendInterestReceived).toHaveBeenCalledWith(
			expect.objectContaining({
				toE164: '919999900001',
				firstName: 'Priya',
				senderName: 'Rohan',
				appPath: 'notifications',
			}),
		);
	});

	it('sends mutual_match WhatsApp to recipients with verified phone', async () => {
		const { service, prisma, whatsAppService } = createService();
		prisma.profile.findMany.mockResolvedValue([
			{
				id: 'ap1',
				candidateUserId: 'cand-a',
				createdByUserId: 'cand-a',
				candidateFullName: 'Asha Patil',
				photos: [],
			},
			{
				id: 'bp1',
				candidateUserId: 'cand-b',
				createdByUserId: 'cand-b',
				candidateFullName: 'Bala Deshmukh',
				photos: [],
			},
		]);
		prisma.userSettings.findUnique.mockResolvedValue({ notifMatches: true });
		prisma.user.findUnique.mockResolvedValue({
			phone: '9999900002',
			phoneCountryCode: '91',
			phoneVerified: true,
			firstName: 'Bala',
			fullName: 'Bala Deshmukh',
		});

		await service.notifyMutualMatch({
			actorUserId: 'cand-a',
			actorProfileId: 'ap1',
			otherProfileId: 'bp1',
		});

		expect(whatsAppService.sendMutualMatch).toHaveBeenCalled();
		expect(whatsAppService.sendMutualMatch).toHaveBeenCalledWith(
			expect.objectContaining({
				appPath: 'matches',
				matchName: expect.any(String),
			}),
		);
	});
});
