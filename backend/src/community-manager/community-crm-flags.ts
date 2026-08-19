import { ForbiddenException } from '@nestjs/common';

export type CommunityCrmFeatureKey =
	| 'manualAdd'
	| 'analytics'
	| 'bulkCrm'
	| 'adminOversight'
	| 'adminReassign';

function envFlagOn(raw: string | undefined, defaultOn: boolean): boolean {
	const value = String(raw ?? '').trim().toLowerCase();
	if (!value) return defaultOn;
	return value !== 'false' && value !== '0' && value !== 'off';
}

export function getCommunityCrmFlags() {
	const master = envFlagOn(process.env.COMMUNITY_CRM_V2_ENABLED, true);

	return {
		v2Enabled: master,
		manualAdd:
			master && envFlagOn(process.env.COMMUNITY_CRM_MANUAL_ADD_ENABLED, true),
		analytics:
			master && envFlagOn(process.env.COMMUNITY_CRM_ANALYTICS_ENABLED, true),
		bulkCrm:
			master && envFlagOn(process.env.COMMUNITY_CRM_BULK_CRM_ENABLED, true),
		adminOversight:
			master
			&& envFlagOn(process.env.COMMUNITY_CRM_ADMIN_OVERSIGHT_ENABLED, true),
		adminReassign:
			master
			&& envFlagOn(process.env.COMMUNITY_CRM_ADMIN_REASSIGN_ENABLED, true),
	};
}

export function assertCommunityCrmFeature(key: CommunityCrmFeatureKey) {
	const flags = getCommunityCrmFlags();
	const enabled: Record<CommunityCrmFeatureKey, boolean> = {
		manualAdd: flags.manualAdd,
		analytics: flags.analytics,
		bulkCrm: flags.bulkCrm,
		adminOversight: flags.adminOversight,
		adminReassign: flags.adminReassign,
	};

	if (!enabled[key]) {
		throw new ForbiddenException(
			'This community CRM capability is temporarily disabled.',
		);
	}
}
