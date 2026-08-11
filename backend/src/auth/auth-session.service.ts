import { createHash, randomBytes } from 'crypto';
import {
	Injectable,
	NotFoundException,
	UnauthorizedException,
} from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import {
	getRefreshTokenExpiresIn,
	jwtExpiresInToMaxAgeSeconds,
	shouldIssueAuthCookie,
} from './auth-cookie';
import { issueAuthTokens } from './auth-tokens';

export type SessionRequestMeta = {
	userAgent?: string | null;
	ipAddress?: string | null;
};

function hashRefreshToken(raw: string): string {
	return createHash('sha256')
		.update(`wani-rt:${String(raw || '').trim()}`)
		.digest('hex');
}

function guessDeviceLabel(userAgent?: string | null): string | null {
	const ua = String(userAgent || '').trim();
	if (!ua) return null;
	const lower = ua.toLowerCase();
	if (lower.includes('iphone') || lower.includes('ipad')) return 'iPhone / iPad';
	if (lower.includes('android')) return 'Android';
	if (lower.includes('windows')) return 'Windows';
	if (lower.includes('mac os') || lower.includes('macintosh')) return 'Mac';
	if (lower.includes('linux')) return 'Linux';
	return 'Web browser';
}

@Injectable()
export class AuthSessionService {
	constructor(private readonly prisma: PrismaService) {}

	async issueSessionTokens(
		jwtService: JwtService,
		user: { id: string; role: string; tokenVersion?: number | null },
		meta: SessionRequestMeta = {},
	) {
		if (!shouldIssueAuthCookie()) {
			return issueAuthTokens(jwtService, user);
		}

		const sessionId = randomBytes(16).toString('hex');
		const tokens = await issueAuthTokens(jwtService, user, sessionId);
		if (!tokens.refreshToken) {
			return tokens;
		}

		const expiresAt = new Date(
			Date.now() + jwtExpiresInToMaxAgeSeconds(String(getRefreshTokenExpiresIn())) * 1000,
		);

		await this.prisma.authSession.create({
			data: {
				id: sessionId,
				userId: user.id,
				refreshTokenHash: hashRefreshToken(tokens.refreshToken),
				userAgent: meta.userAgent ? String(meta.userAgent).slice(0, 512) : null,
				ipAddress: meta.ipAddress ? String(meta.ipAddress).slice(0, 128) : null,
				label: guessDeviceLabel(meta.userAgent),
				expiresAt,
			},
		});

		return tokens;
	}

	async rotateSessionTokens(
		jwtService: JwtService,
		user: { id: string; role: string; tokenVersion?: number | null },
		sessionId: string,
		rawRefreshToken: string,
		meta: SessionRequestMeta = {},
	) {
		const existing = await this.prisma.authSession.findUnique({
			where: { id: sessionId },
		});
		if (
			!existing
			|| existing.userId !== user.id
			|| existing.revokedAt
			|| existing.expiresAt.getTime() <= Date.now()
		) {
			throw new UnauthorizedException('Session expired. Please sign in again.');
		}
		if (existing.refreshTokenHash !== hashRefreshToken(rawRefreshToken)) {
			throw new UnauthorizedException('Session expired. Please sign in again.');
		}

		const tokens = await issueAuthTokens(jwtService, user, sessionId);
		if (!tokens.refreshToken) {
			throw new UnauthorizedException('Refresh is not available.');
		}

		const expiresAt = new Date(
			Date.now() + jwtExpiresInToMaxAgeSeconds(String(getRefreshTokenExpiresIn())) * 1000,
		);

		await this.prisma.authSession.update({
			where: { id: sessionId },
			data: {
				refreshTokenHash: hashRefreshToken(tokens.refreshToken),
				lastSeenAt: new Date(),
				expiresAt,
				userAgent: meta.userAgent
					? String(meta.userAgent).slice(0, 512)
					: existing.userAgent,
				ipAddress: meta.ipAddress
					? String(meta.ipAddress).slice(0, 128)
					: existing.ipAddress,
				label: existing.label || guessDeviceLabel(meta.userAgent),
			},
		});

		return tokens;
	}

	async assertSessionActive(sessionId: string | undefined, userId: string): Promise<void> {
		if (!sessionId) return; // legacy JWTs without sid still rely on tokenVersion
		const session = await this.prisma.authSession.findUnique({
			where: { id: sessionId },
			select: { userId: true, revokedAt: true, expiresAt: true },
		});
		if (
			!session
			|| session.userId !== userId
			|| session.revokedAt
			|| session.expiresAt.getTime() <= Date.now()
		) {
			throw new UnauthorizedException('Session expired. Please sign in again.');
		}
	}

	async touchSession(sessionId: string | undefined): Promise<void> {
		if (!sessionId) return;
		await this.prisma.authSession.updateMany({
			where: { id: sessionId, revokedAt: null },
			data: { lastSeenAt: new Date() },
		});
	}

	async revokeSession(userId: string, sessionId: string): Promise<void> {
		const result = await this.prisma.authSession.updateMany({
			where: { id: sessionId, userId, revokedAt: null },
			data: { revokedAt: new Date() },
		});
		if (result.count === 0) {
			throw new NotFoundException('Session not found');
		}
	}

	async revokeAllForUser(userId: string, exceptSessionId?: string | null): Promise<number> {
		const result = await this.prisma.authSession.updateMany({
			where: {
				userId,
				revokedAt: null,
				...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
			},
			data: { revokedAt: new Date() },
		});
		return result.count;
	}

	async listSessions(userId: string, currentSessionId?: string | null) {
		const rows = await this.prisma.authSession.findMany({
			where: {
				userId,
				revokedAt: null,
				expiresAt: { gt: new Date() },
			},
			orderBy: { lastSeenAt: 'desc' },
			select: {
				id: true,
				label: true,
				userAgent: true,
				ipAddress: true,
				createdAt: true,
				lastSeenAt: true,
				expiresAt: true,
			},
		});

		return rows.map((row) => ({
			...row,
			current: Boolean(currentSessionId && row.id === currentSessionId),
		}));
	}
}
