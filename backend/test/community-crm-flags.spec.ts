import {
	assertCommunityCrmFeature,
	getCommunityCrmFlags,
} from '../src/community-manager/community-crm-flags';

describe('community CRM feature flags', () => {
	const env = process.env;

	beforeEach(() => {
		process.env = { ...env };
		delete process.env.COMMUNITY_CRM_V2_ENABLED;
		delete process.env.COMMUNITY_CRM_MANUAL_ADD_ENABLED;
		delete process.env.COMMUNITY_CRM_ANALYTICS_ENABLED;
		delete process.env.COMMUNITY_CRM_BULK_CRM_ENABLED;
	});

	afterAll(() => {
		process.env = env;
	});

	it('defaults all v2 capabilities to enabled', () => {
		const flags = getCommunityCrmFlags();
		expect(flags.v2Enabled).toBe(true);
		expect(flags.manualAdd).toBe(true);
		expect(flags.analytics).toBe(true);
		expect(flags.bulkCrm).toBe(true);
	});

	it('master switch disables sub-features', () => {
		process.env.COMMUNITY_CRM_V2_ENABLED = 'false';
		const flags = getCommunityCrmFlags();
		expect(flags.v2Enabled).toBe(false);
		expect(flags.manualAdd).toBe(false);
		expect(flags.analytics).toBe(false);
	});

	it('blocks manual add when flag is off', () => {
		process.env.COMMUNITY_CRM_MANUAL_ADD_ENABLED = 'off';
		expect(() => assertCommunityCrmFeature('manualAdd')).toThrow(
			'This community CRM capability is temporarily disabled.',
		);
	});
});
