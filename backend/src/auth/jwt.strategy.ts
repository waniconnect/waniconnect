import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Role } from './roles.enum';
import { PrismaService } from '../prisma/prisma.service';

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

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly prisma: PrismaService) {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not configured');
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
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
