import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { Role } from '../auth/roles.enum';

/**
 * Soft-blocks matching features until kundali/matching essentials exist.
 * Does not block Home, Edit Profile, invites, biodata, or settings.
 */
@Injectable()
export class MatchingEssentialsGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const actor = request.user;
    if (!actor || ![Role.CREATOR, Role.CANDIDATE].includes(actor.role)) {
      return true;
    }

    const profile = actor.role === Role.CANDIDATE
      ? await this.prisma.profile.findUnique({
          where: { candidateUserId: actor.userId },
          select: this.fieldSelect,
        })
      : await this.prisma.profile.findFirst({
          where: { createdByUserId: actor.userId },
          orderBy: { createdAt: 'desc' },
          select: this.fieldSelect,
        });

    if (!profile) {
      throw new ForbiddenException({
        code: 'MATCHING_PROFILE_INCOMPLETE',
        message: 'Finish your profile essentials before using matching features.',
        missingFields: ['community', 'currentResidence', 'birthName', 'birthPlace', 'birthTime', 'photo'],
        nextRoute: '/profile/me/edit?step=1',
      });
    }

    const missingFields = this.getMissingFields(profile);
    if (missingFields.length > 0) {
      throw new ForbiddenException({
        code: 'MATCHING_PROFILE_INCOMPLETE',
        message: missingFields.includes('photo') && missingFields.length === 1
          ? 'Add at least one profile photo before using matching features.'
          : 'Finish your profile essentials before using matching features.',
        missingFields,
        nextRoute: missingFields.includes('photo') && missingFields.length === 1
          ? '/profile/me/edit?step=2'
          : '/profile/me/edit?step=1',
      });
    }

    return true;
  }

  private get fieldSelect() {
    return {
      community: true,
      currentCountry: true,
      currentCountryOther: true,
      currentCity: true,
      currentCityOther: true,
      birthName: true,
      birthPlace: true,
      birthLatitude: true,
      birthLongitude: true,
      birthTime: true,
      photos: { select: { id: true }, take: 1 },
    };
  }

  private getMissingFields(profile: {
    community: string | null;
    currentCountry: string | null;
    currentCountryOther: string | null;
    currentCity: string | null;
    currentCityOther: string | null;
    birthName: string | null;
    birthPlace: string | null;
    birthLatitude: unknown;
    birthLongitude: unknown;
    birthTime: string | null;
    photos?: Array<{ id: string }>;
  }): string[] {
    const missing: string[] = [];
    if (!profile.community) missing.push('community');
    if (
      !profile.currentCountry
      || (profile.currentCountry === 'Other' && !String(profile.currentCountryOther || '').trim())
    ) {
      missing.push('currentResidence');
    } else if (
      !profile.currentCity
      || (profile.currentCity === 'Other' && !String(profile.currentCityOther || '').trim())
    ) {
      missing.push('currentResidence');
    }
    if (!String(profile.birthName || '').trim()) missing.push('birthName');
    if (
      !String(profile.birthPlace || '').trim()
      || profile.birthLatitude == null
      || profile.birthLongitude == null
      || !Number.isFinite(Number(profile.birthLatitude))
      || !Number.isFinite(Number(profile.birthLongitude))
    ) {
      missing.push('birthPlace');
    }
    if (!/^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/.test(String(profile.birthTime || ''))) {
      missing.push('birthTime');
    }
    if (!Array.isArray(profile.photos) || profile.photos.length === 0) {
      missing.push('photo');
    }
    return missing;
  }
}
