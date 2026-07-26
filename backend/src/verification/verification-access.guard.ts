import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { Role } from '../auth/roles.enum';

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
          select: {
            id: true,
            verificationStatus: true,
          },
        },
        createdProfiles: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            id: true,
            verificationStatus: true,
            candidateEmailVerified: true,
            candidatePhoneVerified: true,
          },
        },
      },
    });
    if (!user) {
      throw new ForbiddenException({
        code: 'PROFILE_VERIFICATION_REQUIRED',
        message: 'Complete profile verification to use matching features.',
      });
    }

    const profile = actor.role === Role.CANDIDATE
      ? user.candidateProfile
      : user.createdProfiles[0];
    // Unlock is based on the signed-in account's own contacts.
    // Creators must not wait for the invited candidate to verify — that happens
    // later via invite / candidate login (chat stays candidate-only).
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

    if (!profile || !contactsVerified || profile.verificationStatus !== 'APPROVED') {
      throw new ForbiddenException({
        code: 'PROFILE_VERIFICATION_REQUIRED',
        message: 'Verify your profile to view profiles and use matching features.',
        verificationStatus: !contactsVerified && deadlinePassed
          ? 'ON_HOLD'
          : profile?.verificationStatus || 'DOCUMENT_PENDING',
        profileId: profile?.id || null,
      });
    }

    return true;
  }
}
