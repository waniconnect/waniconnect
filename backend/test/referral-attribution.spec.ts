import { ReferralAttributionService } from '../src/referral/referral-attribution.service';
import {
	ReferralAttributionEventType,
	ReferralAttributionSource,
	CommunityAuditAction,
	AdminAuditEntityType,
} from '../src/prisma/client';

describe('ReferralAttributionService', () => {
	const prisma = {
		referralAttributionLog: { create: jest.fn(), findMany: jest.fn() },
		communityCrmAuditLog: { create: jest.fn() },
		adminAuditLog: { create: jest.fn() },
	};

	const service = new ReferralAttributionService(prisma as any);

	beforeEach(() => {
		jest.clearAllMocks();
	});

	it('records signup attribution across log + audit tables', async () => {
		await service.recordSignupAttribution({
			userId: 'user-1',
			communityManagerId: 'cm-1',
			referralSlug: 'VivaahSanskruti',
			signupType: 'self',
		});

		expect(prisma.referralAttributionLog.create).toHaveBeenCalledWith(
			expect.objectContaining({
				data: expect.objectContaining({
					eventType: ReferralAttributionEventType.SIGNUP_ATTRIBUTED,
					referralSlug: 'vivaahsanskruti',
					userId: 'user-1',
					source: ReferralAttributionSource.SIGNUP_REF,
				}),
			}),
		);
		expect(prisma.communityCrmAuditLog.create).toHaveBeenCalledWith(
			expect.objectContaining({
				data: expect.objectContaining({
					action: CommunityAuditAction.REFERRAL_ATTRIBUTED,
					entityId: 'user-1',
				}),
			}),
		);
		expect(prisma.adminAuditLog.create).toHaveBeenCalledWith(
			expect.objectContaining({
				data: expect.objectContaining({
					entityType: AdminAuditEntityType.USER,
					action: 'REFERRAL_ATTRIBUTED',
				}),
			}),
		);
	});

	it('records CRM manual attribution with dedicated event and audit action', async () => {
		await service.recordSignupAttribution({
			userId: 'user-2',
			communityManagerId: 'cm-1',
			referralSlug: 'demo-community',
			signupType: 'self',
			source: ReferralAttributionSource.CRM_MANUAL,
			actorUserId: 'cm-user-1',
		});

		expect(prisma.referralAttributionLog.create).toHaveBeenCalledWith(
			expect.objectContaining({
				data: expect.objectContaining({
					eventType: ReferralAttributionEventType.CRM_MANUAL_ADD,
					source: ReferralAttributionSource.CRM_MANUAL,
				}),
			}),
		);
		expect(prisma.communityCrmAuditLog.create).toHaveBeenCalledWith(
			expect.objectContaining({
				data: expect.objectContaining({
					action: CommunityAuditAction.REFERRAL_MANUAL_ADD,
					actorUserId: 'cm-user-1',
				}),
			}),
		);
		expect(prisma.adminAuditLog.create).toHaveBeenCalledWith(
			expect.objectContaining({
				data: expect.objectContaining({
					action: 'REFERRAL_MANUAL_ADD',
					actorUserId: 'cm-user-1',
				}),
			}),
		);
	});

	it('logs slug validation without blocking', async () => {
		await service.logSlugValidated('demo-community', 'cm-2');
		expect(prisma.referralAttributionLog.create).toHaveBeenCalledWith(
			expect.objectContaining({
				data: expect.objectContaining({
					eventType: ReferralAttributionEventType.SLUG_VALIDATED,
					referralSlug: 'demo-community',
				}),
			}),
		);
	});
});
