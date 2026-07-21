import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '../prisma/client';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReportDto } from './dto/create-report.dto';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async reportProfile(actor: AuthenticatedUser, profileId: string, dto: CreateReportDto) {
    const targetProfile = await this.prisma.profile.findUnique({
      where: { id: profileId },
      select: { id: true, createdByUserId: true, candidateUserId: true },
    });

    if (!targetProfile) {
      throw new NotFoundException('Profile not found');
    }

    const isOwnProfile =
      (actor.role === Role.CREATOR && targetProfile.createdByUserId === actor.userId) ||
      (actor.role === Role.CANDIDATE && targetProfile.candidateUserId === actor.userId);

    if (isOwnProfile) {
      throw new ForbiddenException('You cannot report your own profile');
    }

    const report = await this.prisma.profileReport.upsert({
      where: {
        reporterUserId_targetProfileId: {
          reporterUserId: actor.userId,
          targetProfileId: profileId,
        },
      },
      create: {
        reporterUserId: actor.userId,
        reporterEmail: dto.reporterEmail,
        targetProfileId: profileId,
        reason: dto.reason,
      },
      update: {
        reporterEmail: dto.reporterEmail,
        reason: dto.reason,
        isResolved: false,
        resolvedAt: null,
        resolvedByUserId: null,
      },
    });

    await this.prisma.adminAuditLog.create({
      data: {
        actorUserId: actor.userId,
        entityType: 'PROFILE_REPORT',
        entityId: report.id,
        action: 'profile_report_submitted',
        metadataJson: {
          targetProfileId: profileId,
          reporterEmail: dto.reporterEmail,
          reason: dto.reason,
        },
      },
    });

    return { success: true, reportId: report.id };
  }
}
