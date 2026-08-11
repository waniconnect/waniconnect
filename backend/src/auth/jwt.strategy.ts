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

export interface JwtPayload {
  sub: string;   // userId
  role: Role;
  /** Session stamp — must match User.tokenVersion */
  tv?: number;
}

export interface AuthenticatedUser {
  userId: string;
  role: Role;
}

function extractJwtFromCookie(req: Request): string | null {
  if (!shouldAcceptAuthCookie()) return null;
  const token = req?.cookies?.[ACCESS_TOKEN_COOKIE_NAME];
  return typeof token === 'string' && token.length > 0 ? token : null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly prisma: PrismaService) {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not configured');
    }

    super({
      // Phase 1 dual: Bearer still preferred when both are present (FE unchanged).
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        extractJwtFromCookie,
      ]),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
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

    return { userId: user.id, role: user.role as Role };
  }
}
