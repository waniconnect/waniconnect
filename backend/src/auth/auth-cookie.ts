import { randomBytes, timingSafeEqual } from 'crypto';
import type { Response } from 'express';
import type { JwtSignOptions } from '@nestjs/jwt';

/** HttpOnly JWT access cookie (Phase 1+). Not readable by JS. */
export const ACCESS_TOKEN_COOKIE_NAME = 'wani_at';

/** HttpOnly refresh JWT cookie (Phase 3+). */
export const REFRESH_TOKEN_COOKIE_NAME = 'wani_rt';

/** Readable double-submit CSRF cookie (Phase 2+). Matched to `X-CSRF-Token`. */
export const CSRF_COOKIE_NAME = 'wani_csrf';

export const CSRF_HEADER_NAME = 'x-csrf-token';

export type AuthCookieMode = 'off' | 'dual' | 'cookie';

/**
 * Phase 1+ default is `dual`: issue cookie + keep JSON accessToken (Bearer still accepted).
 * Set AUTH_COOKIE_MODE=off to disable cookie issue/accept.
 */
export function getAuthCookieMode(): AuthCookieMode {
	const raw = String(process.env.AUTH_COOKIE_MODE || 'cookie')
		.trim()
		.toLowerCase();
	if (raw === 'off' || raw === 'false' || raw === '0') return 'off';
	if (raw === 'dual') return 'dual';
	return 'cookie';
}

export function shouldIssueAuthCookie(): boolean {
	const mode = getAuthCookieMode();
	return mode === 'dual' || mode === 'cookie';
}

export function shouldAcceptAuthCookie(): boolean {
	return shouldIssueAuthCookie();
}

/** Short access TTL when cookies are on; long-lived JWT when cookie mode is off. */
export function getAccessTokenExpiresIn(): JwtSignOptions['expiresIn'] {
	if (!shouldIssueAuthCookie()) {
		return (process.env.JWT_EXPIRES_IN || '7d') as JwtSignOptions['expiresIn'];
	}
	return (process.env.JWT_ACCESS_EXPIRES_IN || '15m') as JwtSignOptions['expiresIn'];
}

export function getRefreshTokenExpiresIn(): JwtSignOptions['expiresIn'] {
	return (process.env.JWT_REFRESH_EXPIRES_IN || process.env.JWT_EXPIRES_IN || '7d') as JwtSignOptions['expiresIn'];
}

/** Parse JWT_EXPIRES_IN-style values into cookie Max-Age seconds. */
export function jwtExpiresInToMaxAgeSeconds(expiresIn?: string): number {
	const raw = String(
		expiresIn || process.env.JWT_EXPIRES_IN || '7d',
	).trim();
	const match = /^(\d+)([smhd])?$/i.exec(raw);
	if (!match) return 7 * 24 * 60 * 60;
	const n = Number(match[1]);
	const unit = (match[2] || 's').toLowerCase();
	if (unit === 's') return n;
	if (unit === 'm') return n * 60;
	if (unit === 'h') return n * 60 * 60;
	return n * 24 * 60 * 60;
}

function cookieSecure(): boolean {
	if (process.env.AUTH_COOKIE_SECURE === 'true') return true;
	if (process.env.AUTH_COOKIE_SECURE === 'false') return false;
	return process.env.NODE_ENV === 'production';
}

function baseCookieOptions(maxAgeMs?: number) {
	return {
		secure: cookieSecure(),
		sameSite: 'lax' as const,
		path: '/',
		...(typeof maxAgeMs === 'number' ? { maxAge: maxAgeMs } : {}),
	};
}

export function setAccessTokenCookie(res: Response, accessToken: string): void {
	if (!shouldIssueAuthCookie()) return;
	if (!accessToken || typeof accessToken !== 'string') return;

	const maxAgeMs = jwtExpiresInToMaxAgeSeconds(String(getAccessTokenExpiresIn())) * 1000;
	res.cookie(ACCESS_TOKEN_COOKIE_NAME, accessToken, {
		...baseCookieOptions(maxAgeMs),
		httpOnly: true,
	});
}

export function clearAccessTokenCookie(res: Response): void {
	res.clearCookie(ACCESS_TOKEN_COOKIE_NAME, {
		...baseCookieOptions(),
		httpOnly: true,
	});
}

export function setRefreshTokenCookie(res: Response, refreshToken: string): void {
	if (!shouldIssueAuthCookie()) return;
	if (!refreshToken || typeof refreshToken !== 'string') return;

	const maxAgeMs = jwtExpiresInToMaxAgeSeconds(String(getRefreshTokenExpiresIn())) * 1000;
	res.cookie(REFRESH_TOKEN_COOKIE_NAME, refreshToken, {
		...baseCookieOptions(maxAgeMs),
		httpOnly: true,
	});
}

export function clearRefreshTokenCookie(res: Response): void {
	res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, {
		...baseCookieOptions(),
		httpOnly: true,
	});
}

export function createCsrfToken(): string {
	return randomBytes(32).toString('hex');
}

export function setCsrfCookie(res: Response, token = createCsrfToken()): string {
	if (!shouldIssueAuthCookie()) return token;
	const maxAgeMs = jwtExpiresInToMaxAgeSeconds(String(getRefreshTokenExpiresIn())) * 1000;
	res.cookie(CSRF_COOKIE_NAME, token, {
		...baseCookieOptions(maxAgeMs),
		httpOnly: false,
	});
	return token;
}

export function clearCsrfCookie(res: Response): void {
	res.clearCookie(CSRF_COOKIE_NAME, {
		...baseCookieOptions(),
		httpOnly: false,
	});
}

export function clearAuthCookies(res: Response): void {
	clearAccessTokenCookie(res);
	clearRefreshTokenCookie(res);
	clearCsrfCookie(res);
}

export function csrfTokensMatch(cookieToken: unknown, headerToken: unknown): boolean {
	if (typeof cookieToken !== 'string' || typeof headerToken !== 'string') return false;
	if (!cookieToken || !headerToken) return false;
	const a = Buffer.from(cookieToken);
	const b = Buffer.from(headerToken);
	if (a.length !== b.length) return false;
	return timingSafeEqual(a, b);
}
