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

/**
 * Mirrors ChatGateway connection gates so REST cannot bypass
 * verified-contact + APPROVED profile requirements.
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
    if (actor.role !== Role.CANDIDATE) {
      throw new ForbiddenException('Chat is only available to candidates');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: actor.userId },
      select: {
        isActive: true,
        isBanned: true,
        emailVerified: true,
        phoneVerified: true,
        candidateProfile: { select: { verificationStatus: true } },
      },
    });

    if (!user || !user.isActive || user.isBanned) {
      throw new UnauthorizedException('Session invalid. Please sign in again.');
    }
    if (!user.emailVerified || !user.phoneVerified) {
      throw new ForbiddenException('Verify email and phone before using chat');
    }
    if (user.candidateProfile?.verificationStatus !== 'APPROVED') {
      throw new ForbiddenException('Chat is available after your profile is approved');
    }

    return true;
  }
}
