import {
	BadRequestException,
	Injectable,
	Logger,
	ServiceUnavailableException,
} from '@nestjs/common';

type TurnstileVerifyResponse = {
	success?: boolean;
	'error-codes'?: string[];
};

export type TurnstilePublicConfig = {
	enabled: boolean;
	siteKey: string | null;
};

/**
 * Cloudflare Turnstile verification for auth / OTP abuse surfaces.
 * Secret: TURNSTILE_SECRET (Spin canonical) or TURNSTILE_SECRET_KEY (legacy alias).
 * Site key: TURNSTILE_SITE_KEY (public).
 * When TURNSTILE_REQUIRED=true, missing config fails closed at assert time.
 */
@Injectable()
export class TurnstileService {
	private readonly logger = new Logger(TurnstileService.name);

	private secretKey(): string {
		return (
			process.env.TURNSTILE_SECRET?.trim()
			|| process.env.TURNSTILE_SECRET_KEY?.trim()
			|| ''
		);
	}

	private siteKey(): string {
		return process.env.TURNSTILE_SITE_KEY?.trim() || '';
	}

	isEnabled(): boolean {
		if (process.env.TURNSTILE_ENABLED === 'false') {
			return false;
		}
		return Boolean(this.secretKey() && this.siteKey());
	}

	isRequired(): boolean {
		return process.env.TURNSTILE_REQUIRED === 'true';
	}

	getPublicConfig(): TurnstilePublicConfig {
		const enabled = this.isEnabled();
		return {
			enabled,
			siteKey: enabled ? this.siteKey() : null,
		};
	}

	async assertValid(
		token: string | undefined | null,
		remoteIp?: string,
	): Promise<void> {
		if (!this.isEnabled()) {
			if (this.isRequired()) {
				throw new ServiceUnavailableException(
					'Bot protection is required but not configured.',
				);
			}
			if (this.secretKey() && !this.siteKey()) {
				this.logger.warn(
					'TURNSTILE_SECRET is set but TURNSTILE_SITE_KEY is missing; captcha skipped.',
				);
			}
			return;
		}

		const trimmed = typeof token === 'string' ? token.trim() : '';
		if (!trimmed) {
			throw new BadRequestException(
				'Please complete the security check and try again.',
			);
		}

		const body = new URLSearchParams();
		body.set('secret', this.secretKey());
		body.set('response', trimmed);
		if (remoteIp?.trim()) {
			body.set('remoteip', remoteIp.trim());
		}

		let payload: TurnstileVerifyResponse;
		try {
			const res = await fetch(
				'https://challenges.cloudflare.com/turnstile/v0/siteverify',
				{
					method: 'POST',
					headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
					body,
				},
			);
			payload = (await res.json()) as TurnstileVerifyResponse;
		} catch (err) {
			this.logger.warn(
				`Turnstile verify request failed: ${err instanceof Error ? err.message : String(err)}`,
			);
			throw new ServiceUnavailableException(
				'Security check temporarily unavailable. Please try again.',
			);
		}

		if (!payload?.success) {
			const codes = Array.isArray(payload?.['error-codes'])
				? payload['error-codes'].join(',')
				: 'unknown';
			this.logger.debug(`Turnstile rejected token (${codes})`);
			throw new BadRequestException(
				'Security check failed. Please refresh and try again.',
			);
		}
	}
}
