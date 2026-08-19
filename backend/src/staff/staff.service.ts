import { Injectable, Logger } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';
import { Prisma } from '../prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { StaffBulkSignupItemDto } from './dto/staff-bulk-signup-item.dto';
import {
  STAFF_BULK_SIGNUP_ACTION,
  summarizeStaffBulkSignup,
} from './staff-bulk-audit.util';

const LOOKUP_MIN_CHARS = 2;

@Injectable()
export class StaffService {
  private readonly logger = new Logger(StaffService.name);

  constructor(
    private readonly authService: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  async bulkSignupStepOne(
    items: StaffBulkSignupItemDto[],
    actorUserId: string,
    meta: { ipAddress?: string | null; userAgent?: string | null } = {},
  ) {
    const outcome = await this.authService.bulkSignupCreatorProfiles(items);
    const afterJson = summarizeStaffBulkSignup(items, outcome);

    try {
      await this.prisma.adminAuditLog.create({
        data: {
          actorUserId,
          entityType: 'USER',
          entityId: actorUserId,
          action: STAFF_BULK_SIGNUP_ACTION,
          afterJson,
          metadataJson: {
            total: afterJson.total,
            created: afterJson.created,
            failed: afterJson.failed,
          },
          ipAddress: meta.ipAddress || null,
          userAgent: meta.userAgent || null,
        },
      });
    } catch (error) {
      this.logger.error(
        'Failed to write staff bulk-signup audit log',
        error instanceof Error ? error.stack : String(error),
      );
    }

    return outcome;
  }

  async getAccount(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        lastSeenAt: true,
        createdAt: true,
      },
    });
    return user;
  }

  async searchUsers(params?: { search?: string; page?: number; pageSize?: number }) {
    const pageSize = Math.min(Math.max(Number(params?.pageSize) || 25, 1), 50);
    const page = Math.max(Number(params?.page) || 1, 1);
    const search = String(params?.search || '').trim();

    if (search.length < LOOKUP_MIN_CHARS) {
      return {
        items: [],
        total: 0,
        page: 1,
        pageSize,
        pageCount: 1,
        minChars: LOOKUP_MIN_CHARS,
      };
    }

    const digits = search.replace(/\D/g, '');
    const orFilters: Prisma.UserWhereInput[] = [
      { fullName: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search } },
      { candidateProfile: { candidateFullName: { contains: search, mode: 'insensitive' } } },
      { candidateProfile: { candidateEmail: { contains: search, mode: 'insensitive' } } },
      { candidateProfile: { candidatePhone: { contains: search } } },
    ];
    if (digits.length >= LOOKUP_MIN_CHARS) {
      orFilters.push({ phone: { contains: digits } });
      orFilters.push({ candidateProfile: { candidatePhone: { contains: digits } } });
    }

    const where: Prisma.UserWhereInput = { OR: orFilters };
    const total = await this.prisma.user.count({ where });
    const pageCount = Math.max(1, Math.ceil(total / pageSize) || 1);
    const safePage = Math.min(page, pageCount);

    const items = await this.prisma.user.findMany({
      where,
      select: {
        id: true,
        role: true,
        fullName: true,
        email: true,
        phone: true,
        isActive: true,
        isBanned: true,
        createdAt: true,
        lastSeenAt: true,
        candidateProfile: {
          select: {
            id: true,
            username: true,
            verificationStatus: true,
            candidateFullName: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (safePage - 1) * pageSize,
      take: pageSize,
    });

    return { items, total, page: safePage, pageSize, pageCount, minChars: LOOKUP_MIN_CHARS };
  }

  async listBulkHistory(actorUserId: string, params?: { page?: number; pageSize?: number }) {
    const pageSize = Math.min(Math.max(Number(params?.pageSize) || 25, 1), 50);
    const page = Math.max(Number(params?.page) || 1, 1);
    const where = {
      actorUserId,
      action: STAFF_BULK_SIGNUP_ACTION,
    };

    const total = await this.prisma.adminAuditLog.count({ where });
    const pageCount = Math.max(1, Math.ceil(total / pageSize) || 1);
    const safePage = Math.min(page, pageCount);

    const items = await this.prisma.adminAuditLog.findMany({
      where,
      select: {
        id: true,
        action: true,
        createdAt: true,
        afterJson: true,
        metadataJson: true,
      },
      orderBy: { createdAt: 'desc' },
      skip: (safePage - 1) * pageSize,
      take: pageSize,
    });

    return { items, total, page: safePage, pageSize, pageCount };
  }
}
