import {
	CallHandler,
	ExecutionContext,
	Injectable,
	NestInterceptor,
} from '@nestjs/common';
import type { Response } from 'express';
import { Observable, tap } from 'rxjs';
import { setAccessTokenCookie, shouldIssueAuthCookie } from './auth-cookie';

/**
 * Phase 1: whenever a handler returns `{ accessToken }`, also Set-Cookie HttpOnly JWT.
 * Frontend keeps using Bearer from storage; cookie is additive for later phases.
 */
@Injectable()
export class AuthCookieInterceptor implements NestInterceptor {
	intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
		if (!shouldIssueAuthCookie()) {
			return next.handle();
		}

		return next.handle().pipe(
			tap((data) => {
				if (!data || typeof data !== 'object') return;
				const token = (data as { accessToken?: unknown }).accessToken;
				if (typeof token !== 'string' || !token) return;
				const res = context.switchToHttp().getResponse<Response>();
				setAccessTokenCookie(res, token);
			}),
		);
	}
}
