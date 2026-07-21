import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Profile } from '../prisma/client';
import { createHash } from 'crypto';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { Role } from '../auth/roles.enum';
import { PrismaService } from '../prisma/prisma.service';
import { KUNDALI_RULE_VERSION } from './rules/ashtakoot-rules';
import { KundaliEngineService, KundaliPersonInput } from './kundali-engine.service';
import {
  GunaMilanRowDto,
  KundaliMatchResponseDto,
  MangalDoshaDto,
} from './dto/kundali-match-response.dto';

type ProfileForKundali = Pick<
  Profile,
  | 'id'
  | 'candidateFullName'
  | 'birthName'
  | 'candidateDateOfBirth'
  | 'birthTime'
  | 'birthPlace'
  | 'birthLatitude'
  | 'birthLongitude'
  | 'birthTimezone'
  | 'candidateGender'
  | 'nakshatra'
  | 'rashi'
  | 'manglik'
>;

@Injectable()
export class KundaliService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly kundaliEngine: KundaliEngineService,
  ) {}

  async getMatchForProfile(actor: AuthenticatedUser, targetProfileId: string): Promise<KundaliMatchResponseDto> {
    const actorProfile = await this.getActorProfile(actor);
    const targetProfile = await this.prisma.profile.findUnique({
      where: { id: targetProfileId },
      select: this.profileSelect,
    });

    if (!targetProfile) {
      throw new NotFoundException('Target profile not found');
    }

    if (actorProfile.id === targetProfile.id) {
      throw new BadRequestException('Cannot compute kundali match for the same profile');
    }

    const actorInput = this.toPersonInput(actorProfile);
    const targetInput = this.toPersonInput(targetProfile);

    const pair = this.assignBoyGirl(actorInput, targetInput);
    const inputHash = this.computeInputHash(pair.boy, pair.girl);

    const cached = await this.prisma.kundaliMatch.findFirst({
      where: {
        boyProfileId: pair.boy.profileId,
        girlProfileId: pair.girl.profileId,
        inputHash,
        ruleVersion: KUNDALI_RULE_VERSION,
      },
      orderBy: { computedAt: 'desc' },
    });

    if (cached) {
      const cachedMetadata = this.toComputedMetadata(cached.metadataJson);
      return {
        boy: this.displayPerson(pair.boy),
        girl: this.displayPerson(pair.girl),
        gunaMilanRows: this.toGunaRows(cached.gunaRowsJson),
        total: {
          obtained: Number(cached.totalScore),
          maximum: Number(cached.maxScore),
        },
        mangalDosha: {
          boy: this.toMangalDto(cached.boyMangalDoshaJson),
          girl: this.toMangalDto(cached.girlMangalDoshaJson),
        },
        metadata: {
          computedAt: cached.computedAt,
          fromCache: true,
          ruleVersion: cached.ruleVersion,
          scorePercent: cachedMetadata?.scorePercent,
          inputSources: cachedMetadata?.inputSources,
        },
      };
    }

    const computed = await this.kundaliEngine.computeMatch(pair.boy, pair.girl);

    await this.prisma.$transaction(async (tx) => {
      const boyDataHash = this.computePersonHash(pair.boy);
      const girlDataHash = this.computePersonHash(pair.girl);

      await tx.kundaliProfileData.upsert({
        where: { profileId: pair.boy.profileId },
        create: {
          profileId: pair.boy.profileId,
          firstName: pair.boy.firstName,
          dateOfBirth: new Date(pair.boy.dobIso),
          timeOfBirth: pair.boy.birthTime,
          birthPlace: pair.boy.birthPlace,
          astroDataJson: computed.boyComputed as unknown as Prisma.InputJsonValue,
          dataHash: boyDataHash,
          ruleVersion: KUNDALI_RULE_VERSION,
          computedAt: new Date(),
        },
        update: {
          firstName: pair.boy.firstName,
          dateOfBirth: new Date(pair.boy.dobIso),
          timeOfBirth: pair.boy.birthTime,
          birthPlace: pair.boy.birthPlace,
          astroDataJson: computed.boyComputed as unknown as Prisma.InputJsonValue,
          dataHash: boyDataHash,
          ruleVersion: KUNDALI_RULE_VERSION,
          computedAt: new Date(),
        },
      });

      await tx.kundaliProfileData.upsert({
        where: { profileId: pair.girl.profileId },
        create: {
          profileId: pair.girl.profileId,
          firstName: pair.girl.firstName,
          dateOfBirth: new Date(pair.girl.dobIso),
          timeOfBirth: pair.girl.birthTime,
          birthPlace: pair.girl.birthPlace,
          astroDataJson: computed.girlComputed as unknown as Prisma.InputJsonValue,
          dataHash: girlDataHash,
          ruleVersion: KUNDALI_RULE_VERSION,
          computedAt: new Date(),
        },
        update: {
          firstName: pair.girl.firstName,
          dateOfBirth: new Date(pair.girl.dobIso),
          timeOfBirth: pair.girl.birthTime,
          birthPlace: pair.girl.birthPlace,
          astroDataJson: computed.girlComputed as unknown as Prisma.InputJsonValue,
          dataHash: girlDataHash,
          ruleVersion: KUNDALI_RULE_VERSION,
          computedAt: new Date(),
        },
      });

      await tx.kundaliMatch.create({
        data: {
          boyProfileId: pair.boy.profileId,
          girlProfileId: pair.girl.profileId,
          inputHash,
          ruleVersion: KUNDALI_RULE_VERSION,
          totalScore: computed.totalObtained,
          maxScore: computed.totalMaximum,
          gunaRowsJson: computed.rows as unknown as Prisma.InputJsonValue,
          boyMangalDoshaJson: computed.boyMangal as unknown as Prisma.InputJsonValue,
          girlMangalDoshaJson: computed.girlMangal as unknown as Prisma.InputJsonValue,
          metadataJson: computed.metadata as unknown as Prisma.InputJsonValue,
          computedAt: new Date(),
        },
      });
    });

    return {
      boy: this.displayPerson(pair.boy),
      girl: this.displayPerson(pair.girl),
      gunaMilanRows: computed.rows,
      total: {
        obtained: computed.totalObtained,
        maximum: computed.totalMaximum,
      },
      mangalDosha: {
        boy: computed.boyMangal,
        girl: computed.girlMangal,
      },
      metadata: {
        computedAt: new Date(),
        fromCache: false,
        ruleVersion: KUNDALI_RULE_VERSION,
        scorePercent: computed.metadata.scorePercent,
        inputSources: computed.metadata.inputSources,
      },
    };
  }

  private get profileSelect() {
    return {
      id: true,
      candidateFullName: true,
      birthName: true,
      candidateDateOfBirth: true,
      birthTime: true,
      birthPlace: true,
      birthLatitude: true,
      birthLongitude: true,
      birthTimezone: true,
      candidateGender: true,
      nakshatra: true,
      rashi: true,
      manglik: true,
    };
  }

  private async getActorProfile(actor: AuthenticatedUser): Promise<ProfileForKundali> {
    if (actor.role !== Role.CANDIDATE && actor.role !== Role.CREATOR) {
      throw new BadRequestException('Only candidate and creator accounts can use kundali matching');
    }

    if (actor.role === Role.CANDIDATE) {
      const profile = await this.prisma.profile.findFirst({
        where: { candidateUserId: actor.userId },
        select: this.profileSelect,
        orderBy: { createdAt: 'desc' },
      });
      if (!profile) {
        throw new NotFoundException('Your profile not found');
      }
      return profile;
    }

    const profile = await this.prisma.profile.findFirst({
      where: { createdByUserId: actor.userId },
      select: this.profileSelect,
      orderBy: { createdAt: 'desc' },
    });

    if (!profile) {
      throw new NotFoundException('Your profile not found');
    }

    return profile;
  }

  private toPersonInput(profile: ProfileForKundali): KundaliPersonInput {
    const fullName = profile.birthName?.trim() || profile.candidateFullName?.trim() || '';
    const firstName = fullName.split(/\s+/).filter(Boolean)[0] || 'Unknown';
    const dob = profile.candidateDateOfBirth;
    const birthTime = profile.birthTime?.trim() || '';
    const birthPlace = profile.birthPlace?.trim() || '';

    const missing: string[] = [];
    if (!fullName) missing.push('first name');
    if (!dob) missing.push('date of birth');
    if (!birthTime) missing.push('time of birth');
    if (!birthPlace) missing.push('place of birth');

    const normalizedGender = this.normalizeGender(profile.candidateGender);
    if (!normalizedGender) {
      missing.push('gender');
    }

    if (missing.length > 0) {
      throw new BadRequestException(
        `Profile is missing required kundali data: ${missing.join(', ')}`,
      );
    }

    return {
      profileId: profile.id,
      fullName,
      firstName,
      birthDate: (dob as Date).toISOString().slice(0, 10),
      dobIso: (dob as Date).toISOString(),
      birthTime,
      birthPlace,
      birthLatitude: profile.birthLatitude != null ? Number(profile.birthLatitude) : null,
      birthLongitude: profile.birthLongitude != null ? Number(profile.birthLongitude) : null,
      birthTimezone: profile.birthTimezone,
      gender: normalizedGender as 'MALE' | 'FEMALE',
      nakshatra: profile.nakshatra,
      rashi: profile.rashi,
      manglik: profile.manglik,
    };
  }

  private assignBoyGirl(a: KundaliPersonInput, b: KundaliPersonInput) {
    if (a.gender === b.gender) {
      throw new BadRequestException('Kundali Milan requires one male and one female profile');
    }

    if (a.gender === 'MALE') {
      return { boy: a, girl: b };
    }

    return { boy: b, girl: a };
  }

  private normalizeGender(value: string | null | undefined): 'MALE' | 'FEMALE' | null {
    if (!value) return null;
    const normalized = value.trim().toLowerCase();
    if (['male', 'm', 'man', 'boy'].includes(normalized)) return 'MALE';
    if (['female', 'f', 'woman', 'girl'].includes(normalized)) return 'FEMALE';
    return null;
  }

  private computeInputHash(boy: KundaliPersonInput, girl: KundaliPersonInput) {
    const payload = {
      boy,
      girl,
      ruleVersion: KUNDALI_RULE_VERSION,
    };

    return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
  }

  private computePersonHash(person: KundaliPersonInput) {
    return createHash('sha256')
      .update(
        JSON.stringify({
          profileId: person.profileId,
          firstName: person.firstName,
          dobIso: person.dobIso,
          birthTime: person.birthTime,
          birthPlace: person.birthPlace,
          birthLatitude: person.birthLatitude,
          birthLongitude: person.birthLongitude,
          birthTimezone: person.birthTimezone,
          gender: person.gender,
          nakshatra: person.nakshatra,
          rashi: person.rashi,
          manglik: person.manglik,
        }),
      )
      .digest('hex');
  }

  private displayPerson(person: KundaliPersonInput) {
    return {
      profileId: person.profileId,
      firstName: person.firstName,
      dateOfBirth: person.dobIso,
      timeOfBirth: person.birthTime,
      placeOfBirth: person.birthPlace,
    };
  }

  private toGunaRows(value: Prisma.JsonValue): GunaMilanRowDto[] {
    if (!Array.isArray(value)) {
      return [];
    }

    return value
      .filter((item) => typeof item === 'object' && item !== null)
      .map((item) => {
        const row = item as Record<string, unknown>;
        return {
          id: Number(row.id ?? 0),
          guna: String(row.guna ?? ''),
          girl: String(row.girl ?? ''),
          boy: String(row.boy ?? ''),
          obtainedPoint: Number(row.obtainedPoint ?? 0),
          maximumPoint: Number(row.maximumPoint ?? 0),
          areaOfLife: String(row.areaOfLife ?? ''),
        };
      })
      .filter((row) => row.id > 0 && row.guna.length > 0);
  }

  private toMangalDto(value: Prisma.JsonValue | null): MangalDoshaDto | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return null;
    }

    const obj = value as Record<string, unknown>;

    return {
      hasMangalDosha: Boolean(obj.hasMangalDosha),
      hasException: Boolean(obj.hasException),
      mangalDoshaType: (obj.mangalDoshaType as 'NONE' | 'ANSHIK' | 'PURNA') || 'NONE',
      description: String(obj.description ?? ''),
      housesTriggered: Array.isArray(obj.housesTriggered)
        ? obj.housesTriggered.map((h) => Number(h)).filter((h) => Number.isFinite(h))
        : [],
    };
  }

  private toComputedMetadata(value: Prisma.JsonValue | null): Pick<KundaliMatchResponseDto['metadata'], 'scorePercent' | 'inputSources'> | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return null;
    }

    const obj = value as Record<string, unknown>;
    const inputSources = obj.inputSources;
    const parsedInputSources =
      inputSources && typeof inputSources === 'object' && !Array.isArray(inputSources)
        ? (inputSources as KundaliMatchResponseDto['metadata']['inputSources'])
        : undefined;

    const scorePercentRaw = Number(obj.scorePercent);

    return {
      scorePercent: Number.isFinite(scorePercentRaw) ? scorePercentRaw : undefined,
      inputSources: parsedInputSources,
    };
  }
}
