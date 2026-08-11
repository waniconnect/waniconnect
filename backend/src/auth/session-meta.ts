import type { Request } from 'express';
import type { SessionRequestMeta } from './auth-session.service';

export function sessionMetaFromRequest(req: Request): SessionRequestMeta {
	const forwarded = req.headers['x-forwarded-for'];
	const forwardedIp =
		typeof forwarded === 'string'
			? forwarded.split(',')[0]?.trim()
			: Array.isArray(forwarded)
				? String(forwarded[0] || '').trim()
				: '';
	return {
		userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null,
		ipAddress: forwardedIp || req.ip || req.socket?.remoteAddress || null,
	};
}
