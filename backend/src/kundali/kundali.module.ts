import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { KundaliController } from './kundali.controller';
import { AstroComputationService } from './astro-computation.service';
import { KundaliEngineService } from './kundali-engine.service';
import { KundaliService } from './kundali.service';
import { VerificationModule } from '../verification/verification.module';

@Module({
  imports: [PrismaModule, VerificationModule],
  controllers: [KundaliController],
  providers: [KundaliService, AstroComputationService, KundaliEngineService],
})
export class KundaliModule {}
