import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { SearchModule } from '../search/search.module';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { VerificationModule } from '../verification/verification.module';

@Module({
  imports: [PrismaModule, SearchModule, VerificationModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
