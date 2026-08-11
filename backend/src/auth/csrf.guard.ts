import {
	CanActivate,
	ExecutionContext,
	ForbiddenException,
	Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import {
	ACCESS_TOKEN_COOKIE_NAME,
	CSRF_COOKIE_NAME,
	CSRF_HEADER_NAME,
	csrfTokensMatch,
	shouldAcceptAuthCookie,
} from './auth-cookie';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Phase 2: require double-submit CSRF when the browser authenticates via HttpOnly cookie.
 * Bearer Authorization clients (sockets until Phase 4, tooling) skip CSRF.
 */
@Injectable()
export class CsrfGuard implements CanActivate {
	canActivate(context: ExecutionContext): boolean {
		if (!shouldAcceptAuthCookie()) return true;
		if (context.getType() !== 'http') return true;

		const req = context.switchToHttp().getRequest<Request>();
		const method = String(req.method || 'GET').toUpperCase();
		if (SAFE_METHODS.has(method)) return true;

		const authHeader = req.headers.authorization;
		if (
			typeof authHeader === 'string' &&
			authHeader.toLowerCase().startsWith('bearer ')
		) {
			return true;
		}

		const hasAuthCookie = Boolean(req.cookies?.[ACCESS_TOKEN_COOKIE_NAME]);
		if (!hasAuthCookie) return true;

		// Always allow logout/refresh to clear or rotate cookies even if CSRF is missing/stale.
		const path = String(req.path || req.url || '');
		if (path.includes('/auth/logout') || path.includes('/auth/refresh')) return true;

		const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
		const headerToken = req.headers[CSRF_HEADER_NAME];
		if (!csrfTokensMatch(cookieToken, headerToken)) {
			throw new ForbiddenException({
				code: 'CSRF_INVALID',
				message: 'Invalid or missing CSRF token.',
			});
		}

		return true;
	}
}
