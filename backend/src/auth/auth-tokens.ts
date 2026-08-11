import type { JwtService } from '@nestjs/jwt';
import {
	getAccessTokenExpiresIn,
	getRefreshTokenExpiresIn,
	shouldIssueAuthCookie,
} from './auth-cookie';

type SessionUser = {
	id: string;
	role: string;
	tokenVersion?: number | null;
};

export async function issueAuthTokens(
	jwtService: JwtService,
	user: SessionUser,
	sessionId?: string,
): Promise<{ accessToken: string; refreshToken?: string }> {
	const tv = user.tokenVersion ?? 0;
	const accessClaims: Record<string, unknown> = {
		sub: user.id,
		role: user.role,
		tv,
	};
	if (sessionId) accessClaims.sid = sessionId;

	const accessToken = await jwtService.signAsync(accessClaims, {
		expiresIn: getAccessTokenExpiresIn(),
	});

	if (!shouldIssueAuthCookie()) {
		return { accessToken };
	}

	const refreshClaims: Record<string, unknown> = {
		sub: user.id,
		typ: 'refresh',
		tv,
	};
	if (sessionId) refreshClaims.sid = sessionId;

	const refreshToken = await jwtService.signAsync(refreshClaims, {
		expiresIn: getRefreshTokenExpiresIn(),
	});

	return { accessToken, refreshToken };
}
