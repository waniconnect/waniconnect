import { BadRequestException } from '@nestjs/common';
import { TurnstileService } from '../src/security/turnstile.service';

describe('TurnstileService', () => {
	const originalFetch = global.fetch;
	const originalEnv = { ...process.env };

	afterEach(() => {
		process.env = { ...originalEnv };
		global.fetch = originalFetch;
		jest.restoreAllMocks();
	});

	it('skips verification when secret is unset', async () => {
		delete process.env.TURNSTILE_SECRET;
		delete process.env.TURNSTILE_SECRET_KEY;
		delete process.env.TURNSTILE_SITE_KEY;
		delete process.env.TURNSTILE_REQUIRED;
		const service = new TurnstileService();
		await expect(service.assertValid(undefined)).resolves.toBeUndefined();
		expect(service.getPublicConfig()).toEqual({ enabled: false, siteKey: null });
	});

	it('can be forced off with TURNSTILE_ENABLED=false', async () => {
		process.env.TURNSTILE_ENABLED = 'false';
		process.env.TURNSTILE_SECRET = 'spin-secret';
		process.env.TURNSTILE_SITE_KEY = '0x4AAAAAAD-e_LgunEuWcI6x';
		const service = new TurnstileService();
		expect(service.isEnabled()).toBe(false);
		await expect(service.assertValid(undefined)).resolves.toBeUndefined();
		expect(service.getPublicConfig()).toEqual({ enabled: false, siteKey: null });
	});

	it('accepts Spin TURNSTILE_SECRET env name', async () => {
		delete process.env.TURNSTILE_SECRET_KEY;
		process.env.TURNSTILE_SECRET = 'spin-secret';
		process.env.TURNSTILE_SITE_KEY = '0x4AAAAAAD-e_LgunEuWcI6x';
		global.fetch = jest.fn().mockResolvedValue({
			json: async () => ({ success: true }),
		}) as unknown as typeof fetch;
		const service = new TurnstileService();
		await expect(service.assertValid('tok')).resolves.toBeUndefined();
		const body = (global.fetch as jest.Mock).mock.calls[0][1].body as URLSearchParams;
		expect(body.get('secret')).toBe('spin-secret');
	});

	it('skips enforcement when site key is missing', async () => {
		process.env.TURNSTILE_SECRET = 'test-secret';
		delete process.env.TURNSTILE_SITE_KEY;
		const service = new TurnstileService();
		await expect(service.assertValid(undefined)).resolves.toBeUndefined();
		expect(service.isEnabled()).toBe(false);
	});

	it('requires a token when both keys are set', async () => {
		process.env.TURNSTILE_SECRET = 'test-secret';
		process.env.TURNSTILE_SITE_KEY = 'test-site';
		const service = new TurnstileService();
		await expect(service.assertValid('')).rejects.toBeInstanceOf(BadRequestException);
		expect(service.getPublicConfig()).toEqual({
			enabled: true,
			siteKey: 'test-site',
		});
	});

	it('accepts a successful siteverify response', async () => {
		process.env.TURNSTILE_SECRET_KEY = 'legacy-secret';
		process.env.TURNSTILE_SITE_KEY = 'test-site';
		global.fetch = jest.fn().mockResolvedValue({
			json: async () => ({ success: true }),
		}) as unknown as typeof fetch;

		const service = new TurnstileService();
		await expect(service.assertValid('tok', '1.2.3.4')).resolves.toBeUndefined();
		expect(global.fetch).toHaveBeenCalled();
	});
});
