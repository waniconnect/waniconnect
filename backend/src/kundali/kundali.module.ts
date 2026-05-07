import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { KundaliController } from './kundali.controller';
import { AstroComputationService } from './astro-computation.service';
import { KundaliEngineService } from './kundali-engine.service';
import { KundaliService } from './kundali.service';

@Module({
  imports: [PrismaModule],
  controllers: [KundaliController],
  providers: [KundaliService, AstroComputationService, KundaliEngineService],
})
export class KundaliModule {}
