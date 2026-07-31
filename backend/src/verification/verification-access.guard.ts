import {
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { Role } from '../auth/roles.enum';

/**
 * Legacy hard Aadhaar/contact gate is retired in favor of the soft browse
 * limit (AADHAAR_BROWSE_GATE_ENABLED). This guard still applies the contact
 * deadline → ON_HOLD side-effect for admin queues, but never blocks routes.
 */
@Injectable()
export class VerificationAccessGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const actor = request.user;
    if (!actor || ![Role.CREATOR, Role.CANDIDATE].includes(actor.role)) return true;

    const user = await this.prisma.user.findUnique({
      where: { id: actor.userId },
      select: {
        emailVerified: true,
        phoneVerified: true,
        contactVerificationDeadline: true,
        verificationHeldAt: true,
        candidateProfile: {
          select: { id: true },
        },
        createdProfiles: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { id: true },
        },
      },
    });
    if (!user) return true;

    const profile = actor.role === Role.CANDIDATE
      ? user.candidateProfile
      : user.createdProfiles[0];
    const contactsVerified = Boolean(user.emailVerified && user.phoneVerified);
    const deadlinePassed = Boolean(
      user.contactVerificationDeadline
      && user.contactVerificationDeadline <= new Date(),
    );

    if (!contactsVerified && deadlinePassed && !user.verificationHeldAt) {
      await this.prisma.$transaction([
        this.prisma.user.update({
          where: { id: actor.userId },
          data: { verificationHeldAt: new Date() },
        }),
        ...(profile
          ? [
              this.prisma.profile.update({
                where: { id: profile.id },
                data: { verificationStatus: 'ON_HOLD' },
              }),
            ]
          : []),
      ]);
    }

    return true;
  }
}
