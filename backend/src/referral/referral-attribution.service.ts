import { Injectable } from '@nestjs/common';
import {
	AdminAuditEntityType,
	CommunityAuditAction,
	Prisma,
	ReferralAttributionEventType,
	ReferralAttributionSource,
} from '../prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type Tx = Prisma.TransactionClient;

export type SignupAttributionParams = {
	userId: string;
	communityManagerId: string;
	referralSlug: string;
	signupType: 'self' | 'creator';
	source?: ReferralAttributionSource;
	actorUserId?: string;
};

@Injectable()
export class ReferralAttributionService {
	constructor(private readonly prisma: PrismaService) {}

	async logSlugValidated(slug: string, communityManagerId: string) {
		const referralSlug = String(slug || '').trim().toLowerCase();
		if (!referralSlug || !communityManagerId) return;

		try {
			await this.prisma.referralAttributionLog.create({
				data: {
					eventType: ReferralAttributionEventType.SLUG_VALIDATED,
					referralSlug,
					communityManagerId,
					source: ReferralAttributionSource.JOIN_LINK,
					metadataJson: { channel: 'join_slug_validation' },
				},
			});
		} catch {
			// never block public slug validation
		}
	}

	async recordSignupAttribution(
		params: SignupAttributionParams,
		tx?: Tx,
	) {
		const db = tx ?? this.prisma;
		const referralSlug = String(params.referralSlug || '').trim().toLowerCase();
		if (!referralSlug || !params.communityManagerId || !params.userId) return;

		const source = params.source ?? ReferralAttributionSource.SIGNUP_REF;
		const isManual = source === ReferralAttributionSource.CRM_MANUAL;
		const eventType = isManual
			? ReferralAttributionEventType.CRM_MANUAL_ADD
			: ReferralAttributionEventType.SIGNUP_ATTRIBUTED;
		const auditAction = isManual
			? CommunityAuditAction.REFERRAL_MANUAL_ADD
			: CommunityAuditAction.REFERRAL_ATTRIBUTED;
		const adminAction = isManual ? 'REFERRAL_MANUAL_ADD' : 'REFERRAL_ATTRIBUTED';
		const actorUserId = params.actorUserId || params.userId;

		const metadata = {
			referralSlug,
			signupType: params.signupType,
			source,
		};

		try {
			await db.referralAttributionLog.create({
				data: {
					eventType,
					referralSlug,
					communityManagerId: params.communityManagerId,
					userId: params.userId,
					source,
					metadataJson: metadata,
				},
			});

			await db.communityCrmAuditLog.create({
				data: {
					communityManagerId: params.communityManagerId,
					actorUserId,
					action: auditAction,
					entityType: 'USER',
					entityId: params.userId,
					meta: metadata,
				},
			});

			await db.adminAuditLog.create({
				data: {
					actorUserId,
					entityType: AdminAuditEntityType.USER,
					entityId: params.userId,
					action: adminAction,
					afterJson: {
						communityManagerId: params.communityManagerId,
						referralSlug,
						signupType: params.signupType,
						source,
					},
					metadataJson: metadata,
				},
			});
		} catch {
			// signup must succeed even if attribution audit fails
		}
	}

	async getLineageForUser(userId: string) {
		const logs = await this.prisma.referralAttributionLog.findMany({
			where: { userId },
			orderBy: { createdAt: 'asc' },
			include: {
				communityManager: {
					select: { id: true, groupName: true, slug: true },
				},
			},
		});

		return logs.map((log) => ({
			id: log.id,
			eventType: log.eventType,
			referralSlug: log.referralSlug,
			source: log.source,
			createdAt: log.createdAt,
			communityManager: log.communityManager
				? {
						id: log.communityManager.id,
						groupName: log.communityManager.groupName,
						slug: log.communityManager.slug,
					}
				: null,
			metadata: log.metadataJson,
		}));
	}
}
