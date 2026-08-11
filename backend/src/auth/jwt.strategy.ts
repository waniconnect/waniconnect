import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Request } from 'express';
import { Role } from './roles.enum';
import { PrismaService } from '../prisma/prisma.service';
import {
  ACCESS_TOKEN_COOKIE_NAME,
  shouldAcceptAuthCookie,
} from './auth-cookie';
import { AuthSessionService } from './auth-session.service';

export interface JwtPayload {
  sub: string;   // userId
  role: Role;
  /** Session stamp — must match User.tokenVersion */
  tv?: number;
  /** Refresh tokens must never authenticate API requests */
  typ?: string;
  /** Phase 7 per-device session id */
  sid?: string;
}

export interface AuthenticatedUser {
  userId: string;
  role: Role;
  sessionId?: string;
}

function extractJwtFromCookie(req: Request): string | null {
  if (!shouldAcceptAuthCookie()) return null;
  const token = req?.cookies?.[ACCESS_TOKEN_COOKIE_NAME];
  return typeof token === 'string' && token.length > 0 ? token : null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authSessions: AuthSessionService,
  ) {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not configured');
    }

    super({
      // Bearer preferred when both present; cookie used by Phase 2+ browser HTTP.
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        extractJwtFromCookie,
      ]),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    if (payload?.typ === 'refresh') {
      throw new UnauthorizedException('Session invalid. Please sign in again.');
    }
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        role: true,
        isActive: true,
        isBanned: true,
        tokenVersion: true,
      },
    });

    if (!user || user.isBanned || !user.isActive) {
      throw new UnauthorizedException('Session invalid. Please sign in again.');
    }

    const tokenVersion = Number(payload.tv ?? 0);
    if (tokenVersion !== user.tokenVersion) {
      throw new UnauthorizedException('Session expired. Please sign in again.');
    }

    if (payload.sid) {
      await this.authSessions.assertSessionActive(payload.sid, user.id);
    }

    return {
      userId: user.id,
      role: user.role as Role,
      sessionId: payload.sid,
    };
  }
}
