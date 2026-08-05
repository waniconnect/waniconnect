import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { VerificationController } from './verification.controller';
import { VerificationService } from './verification.service';
import { VerificationAccessGuard } from './verification-access.guard';
import { MatchingEssentialsGuard } from './matching-essentials.guard';
import { VerificationMaintenanceService } from './verification-maintenance.service';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [PrismaModule, NotificationsModule],
  controllers: [VerificationController],
  providers: [
    VerificationService,
    VerificationAccessGuard,
    MatchingEssentialsGuard,
    VerificationMaintenanceService,
  ],
  exports: [VerificationService, VerificationAccessGuard, MatchingEssentialsGuard],
})
export class VerificationModule {}
