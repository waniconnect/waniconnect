import {
	CallHandler,
	ExecutionContext,
	Injectable,
	NestInterceptor,
} from '@nestjs/common';
import type { Response } from 'express';
import { Observable, map } from 'rxjs';
import {
	getAuthCookieMode,
	setAccessTokenCookie,
	setCsrfCookie,
	setRefreshTokenCookie,
	shouldIssueAuthCookie,
} from './auth-cookie';

type AuthPayload = {
	accessToken?: unknown;
	refreshToken?: unknown;
	[key: string]: unknown;
};

/**
 * Phase 1–3: Set HttpOnly access (+ refresh) cookies and readable CSRF when login returns tokens.
 * Phase 6 (`cookie` mode): strip tokens from JSON so browsers never see JWTs in JS.
 */
@Injectable()
export class AuthCookieInterceptor implements NestInterceptor {
	intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
		if (!shouldIssueAuthCookie()) {
			return next.handle();
		}

		return next.handle().pipe(
			map((data) => {
				if (!data || typeof data !== 'object') return data;
				const payload = data as AuthPayload;
				const accessToken = payload.accessToken;
				if (typeof accessToken !== 'string' || !accessToken) return data;

				const res = context.switchToHttp().getResponse<Response>();
				setAccessTokenCookie(res, accessToken);
				setCsrfCookie(res);

				const refreshToken = payload.refreshToken;
				if (typeof refreshToken === 'string' && refreshToken) {
					setRefreshTokenCookie(res, refreshToken);
				}

				const nextPayload: AuthPayload = { ...payload };
				delete nextPayload.refreshToken;
				if (getAuthCookieMode() === 'cookie') {
					delete nextPayload.accessToken;
				}
				return nextPayload;
			}),
		);
	}
}
