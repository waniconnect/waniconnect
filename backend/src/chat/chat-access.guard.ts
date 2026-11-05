import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { Role } from '../auth/roles.enum';
import { PrismaService } from '../prisma/prisma.service';

/** Human-readable contact gate (used by UI soft prompts / send path). */
export function chatContactVerificationMessage(
  emailVerified: boolean,
  phoneVerified: boolean,
): string | null {
  if (emailVerified && phoneVerified) return null;
  if (!emailVerified && !phoneVerified) {
    return 'Verify email and phone before sending messages';
  }
  if (!emailVerified) {
    return 'Verify your email before sending messages';
  }
  return 'Verify your phone before sending messages';
}

/**
 * Allows candidates and creators to open chat (list + read) without hard-blocking
 * on email / phone / Aadhaar. Outgoing send rules + Cr↔Cr-only are in ChatService.
 */
@Injectable()
export class ChatAccessGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const actor = request.user;
    if (!actor?.userId) {
      throw new UnauthorizedException('Authentication required');
    }
    if (actor.role !== Role.CANDIDATE && actor.role !== Role.CREATOR) {
      throw new ForbiddenException('Chat is only available to candidates and creators');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: actor.userId },
      select: {
        isActive: true,
        isBanned: true,
      },
    });

    if (!user || !user.isActive || user.isBanned) {
      throw new UnauthorizedException('Session invalid. Please sign in again.');
    }

    return true;
  }
}
