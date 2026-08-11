import type { Response } from 'express';

/** HttpOnly JWT access cookie (Phase 1+). Not readable by JS. */
export const ACCESS_TOKEN_COOKIE_NAME = 'wani_at';

export type AuthCookieMode = 'off' | 'dual' | 'cookie';

/**
 * Phase 1 default is `dual`: issue cookie + keep JSON accessToken (Bearer still works).
 * Set AUTH_COOKIE_MODE=off to disable cookie issue/accept without a redeploy of FE.
 */
export function getAuthCookieMode(): AuthCookieMode {
	const raw = String(process.env.AUTH_COOKIE_MODE || 'dual')
		.trim()
		.toLowerCase();
	if (raw === 'off' || raw === 'false' || raw === '0') return 'off';
	if (raw === 'cookie') return 'cookie';
	return 'dual';
}

export function shouldIssueAuthCookie(): boolean {
	const mode = getAuthCookieMode();
	return mode === 'dual' || mode === 'cookie';
}

export function shouldAcceptAuthCookie(): boolean {
	return shouldIssueAuthCookie();
}

/** Parse JWT_EXPIRES_IN-style values into cookie Max-Age seconds. */
export function jwtExpiresInToMaxAgeSeconds(expiresIn?: string): number {
	const raw = String(expiresIn || process.env.JWT_EXPIRES_IN || '7d').trim();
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

export function setAccessTokenCookie(res: Response, accessToken: string): void {
	if (!shouldIssueAuthCookie()) return;
	if (!accessToken || typeof accessToken !== 'string') return;

	const maxAgeMs = jwtExpiresInToMaxAgeSeconds() * 1000;
	res.cookie(ACCESS_TOKEN_COOKIE_NAME, accessToken, {
		httpOnly: true,
		secure: cookieSecure(),
		sameSite: 'lax',
		path: '/',
		maxAge: maxAgeMs,
	});
}

export function clearAccessTokenCookie(res: Response): void {
	res.clearCookie(ACCESS_TOKEN_COOKIE_NAME, {
		httpOnly: true,
		secure: cookieSecure(),
		sameSite: 'lax',
		path: '/',
	});
}
