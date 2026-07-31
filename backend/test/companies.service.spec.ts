import { CompaniesService } from '../src/companies/companies.service';
import { logoDevUsageTracker } from '../src/companies/logo-dev-usage';

describe('CompaniesService', () => {
	const originalFetch = global.fetch;
	const originalSecret = process.env.LOGO_DEV_SECRET_KEY;
	const originalPk = process.env.LOGO_DEV_PUBLISHABLE_KEY;

	beforeEach(() => {
		logoDevUsageTracker.resetForTests();
	});

	afterEach(() => {
		global.fetch = originalFetch;
		process.env.LOGO_DEV_SECRET_KEY = originalSecret;
		process.env.LOGO_DEV_PUBLISHABLE_KEY = originalPk;
		jest.restoreAllMocks();
	});

	it('returns limited when secret key is missing', async () => {
		delete process.env.LOGO_DEV_SECRET_KEY;
		const service = new CompaniesService();
		await expect(service.search('Google', 6, '1.1.1.1')).resolves.toEqual({
			results: [],
			limited: true,
			message: 'Company search is not configured.',
		});
	});

	it('returns empty for short queries without calling Logo.dev', async () => {
		process.env.LOGO_DEV_SECRET_KEY = 'sk_test';
		const fetchMock = jest.fn();
		global.fetch = fetchMock as unknown as typeof fetch;
		const service = new CompaniesService();
		await expect(service.search('ab', 6, '1.1.1.1')).resolves.toEqual({
			results: [],
			limited: false,
			message: null,
		});
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('maps Logo.dev results with preview image URLs for the dropdown', async () => {
		process.env.LOGO_DEV_SECRET_KEY = 'sk_test';
		process.env.LOGO_DEV_PUBLISHABLE_KEY = 'pk_test';
		global.fetch = jest.fn().mockResolvedValue({
			ok: true,
			json: async () => ([
				{
					name: 'Sweetgreen',
					domain: 'sweetgreen.com',
					logo_url: 'https://img.logo.dev/sweetgreen.com?token=pk_upstream',
				},
				{
					name: 'Google',
					domain: 'google.com',
					logo_url: 'https://img.logo.dev/google.com',
				},
			]),
		}) as unknown as typeof fetch;

		const service = new CompaniesService();
		const payload = await service.search('sweet', 6, '2.2.2.2');

		expect(global.fetch).toHaveBeenCalledWith(
			expect.stringContaining('https://api.logo.dev/search?'),
			expect.objectContaining({
				headers: expect.objectContaining({
					Authorization: 'Bearer sk_test',
				}),
			}),
		);
		expect(payload.limited).toBe(false);
		expect(payload.results).toHaveLength(2);
		expect(payload.results[0]).toEqual(expect.objectContaining({
			name: 'Sweetgreen',
			domain: 'sweetgreen.com',
		}));
		expect(payload.results[0].logoUrl).toContain('img.logo.dev');
		expect(payload.results[0].logoUrl).toContain('format=webp');
		expect(payload.results[1].logoUrl).toContain('token=pk_test');
	});

	it('returns limited when Logo.dev responds 429', async () => {
		process.env.LOGO_DEV_SECRET_KEY = 'sk_test';
		global.fetch = jest.fn().mockResolvedValue({
			ok: false,
			status: 429,
			json: async () => ({}),
		}) as unknown as typeof fetch;

		const service = new CompaniesService();
		const payload = await service.search('Acme', 6, '3.3.3.3');
		expect(payload.results).toEqual([]);
		expect(payload.limited).toBe(true);
	});

	it('rate-limits repeated searches from the same IP when flag is on', async () => {
		process.env.LOGO_DEV_SECRET_KEY = 'sk_test';
		process.env.LOGO_DEV_RATE_LIMITS_ENABLED = 'true';
		process.env.LOGO_DEV_SEARCH_PER_IP_HOUR = '2';
		global.fetch = jest.fn().mockResolvedValue({
			ok: true,
			json: async () => ([{ name: 'Acme', domain: 'acme.com' }]),
		}) as unknown as typeof fetch;

		const service = new CompaniesService();
		await service.search('acm', 6, '9.9.9.9');
		await service.search('acme', 6, '9.9.9.9');
		const limited = await service.search('acmex', 6, '9.9.9.9');
		expect(limited.limited).toBe(true);
		expect(limited.results).toEqual([]);
		delete process.env.LOGO_DEV_SEARCH_PER_IP_HOUR;
		delete process.env.LOGO_DEV_RATE_LIMITS_ENABLED;
	});

	it('skips rate limits when LOGO_DEV_RATE_LIMITS_ENABLED is false', async () => {
		process.env.LOGO_DEV_SECRET_KEY = 'sk_test';
		process.env.LOGO_DEV_RATE_LIMITS_ENABLED = 'false';
		process.env.LOGO_DEV_SEARCH_PER_IP_HOUR = '1';
		global.fetch = jest.fn().mockResolvedValue({
			ok: true,
			json: async () => ([{ name: 'Acme', domain: 'acme.com' }]),
		}) as unknown as typeof fetch;

		const service = new CompaniesService();
		await service.search('acm', 6, '8.8.8.8');
		const second = await service.search('acme', 6, '8.8.8.8');
		expect(second.limited).toBe(false);
		expect(second.results).toHaveLength(1);
		delete process.env.LOGO_DEV_SEARCH_PER_IP_HOUR;
		delete process.env.LOGO_DEV_RATE_LIMITS_ENABLED;
	});
});
