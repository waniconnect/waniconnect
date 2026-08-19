import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { ReferralAttributionService } from './referral-attribution.service';

@Module({
	imports: [PrismaModule],
	providers: [ReferralAttributionService],
	exports: [ReferralAttributionService],
})
export class ReferralModule {}
