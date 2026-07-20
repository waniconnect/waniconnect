import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { VerificationController } from './verification.controller';
import { VerificationService } from './verification.service';
import { VerificationAccessGuard } from './verification-access.guard';
import { VerificationMaintenanceService } from './verification-maintenance.service';

@Module({
  imports: [PrismaModule],
  controllers: [VerificationController],
  providers: [VerificationService, VerificationAccessGuard, VerificationMaintenanceService],
  exports: [VerificationService, VerificationAccessGuard],
})
export class VerificationModule {}
