import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { VerificationService } from './verification.service';

@Injectable()
export class VerificationMaintenanceService {
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly verificationService: VerificationService,
  ) {}

  @Cron('0 */30 * * * *')
  async runMaintenance() {
    if (this.running) return;
    this.running = true;
    try {
      const now = new Date();
      const overdueUsers = await this.prisma.user.findMany({
        where: {
          role: { in: ['CREATOR', 'CANDIDATE'] },
          contactVerificationDeadline: { lte: now },
          verificationHeldAt: null,
          OR: [
            { emailVerified: false },
            { phoneVerified: false },
          ],
        },
        select: { id: true },
        take: 500,
      });
      const userIds = overdueUsers.map((user) => user.id);
      if (userIds.length > 0) {
        await this.prisma.$transaction([
          this.prisma.user.updateMany({
            where: { id: { in: userIds } },
            data: { verificationHeldAt: now },
          }),
          this.prisma.profile.updateMany({
            where: { candidateUserId: { in: userIds } },
            data: { verificationStatus: 'ON_HOLD' },
          }),
        ]);
      }

      await this.verificationService.purgeDueDocuments();
    } finally {
      this.running = false;
    }
  }
}
