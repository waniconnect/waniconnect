import type { Socket } from 'socket.io';
import {
	ACCESS_TOKEN_COOKIE_NAME,
	shouldAcceptAuthCookie,
} from './auth-cookie';

function parseCookieHeader(cookieHeader: unknown): Record<string, string> {
	const out: Record<string, string> = {};
	if (typeof cookieHeader !== 'string' || !cookieHeader) return out;
	for (const part of cookieHeader.split(';')) {
		const idx = part.indexOf('=');
		if (idx <= 0) continue;
		const key = part.slice(0, idx).trim();
		const raw = part.slice(idx + 1).trim();
		if (!key) continue;
		try {
			out[key] = decodeURIComponent(raw);
		} catch {
			out[key] = raw;
		}
	}
	return out;
}

/**
 * Phase 4: Socket.IO JWT from handshake.auth.token (legacy) or HttpOnly access cookie.
 */
export function extractSocketAccessToken(client: Socket): string | null {
	const authToken = client.handshake?.auth?.token;
	if (typeof authToken === 'string' && authToken.trim()) {
		return authToken.trim();
	}

	if (!shouldAcceptAuthCookie()) return null;

	const cookies = parseCookieHeader(client.handshake?.headers?.cookie);
	const fromCookie = cookies[ACCESS_TOKEN_COOKIE_NAME];
	return typeof fromCookie === 'string' && fromCookie.trim()
		? fromCookie.trim()
		: null;
}
