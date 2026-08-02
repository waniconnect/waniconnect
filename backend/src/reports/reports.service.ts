import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '../prisma/client';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReportDto } from './dto/create-report.dto';
import { CreateBugReportDto } from './dto/create-bug-report.dto';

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

  async submitBugReport(
    actor: AuthenticatedUser,
    dto: CreateBugReportDto,
    requestUserAgent?: string,
  ) {
    const reporter = await this.prisma.user.findUnique({
      where: { id: actor.userId },
      select: { id: true, email: true, fullName: true },
    });
    if (!reporter) {
      throw new NotFoundException('User not found');
    }

    const attachments = dto.attachments || [];
    const expectedPrefix = `bug-reports/${actor.userId}/`;
    for (const file of attachments) {
      if (!file.storageKey.startsWith(expectedPrefix)) {
        throw new BadRequestException('Invalid screenshot upload. Please try again.');
      }
    }

    const description = dto.description.trim();
    if (description.length < 10) {
      throw new BadRequestException('Please describe the problem in a bit more detail.');
    }

    const reporterEmail = (dto.reporterEmail || reporter.email || '').trim() || null;

    const report = await this.prisma.bugReport.create({
      data: {
        reporterUserId: actor.userId,
        reporterEmail,
        category: dto.category,
        pageArea: dto.pageArea,
        description,
        appPath: dto.appPath?.trim() || null,
        userAgent: (dto.userAgent || requestUserAgent || '').trim().slice(0, 500) || null,
        attachments: attachments.length
          ? {
              create: attachments.map((file, index) => ({
                storageKey: file.storageKey,
                url: file.url,
                contentType: file.contentType || null,
                fileSizeBytes: file.fileSizeBytes ?? null,
                sortOrder: index,
              })),
            }
          : undefined,
      },
      select: { id: true },
    });

    await this.prisma.adminAuditLog.create({
      data: {
        actorUserId: actor.userId,
        entityType: 'BUG_REPORT',
        entityId: report.id,
        action: 'bug_report_submitted',
        metadataJson: {
          category: dto.category,
          pageArea: dto.pageArea,
          attachmentCount: attachments.length,
        },
      },
    });

    return {
      success: true,
      reportId: report.id,
      message: 'Thank you. Our team will review your report.',
    };
  }
}
