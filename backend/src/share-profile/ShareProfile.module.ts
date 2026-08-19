import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { ShareProfileController } from './ShareProfile.controller';
import { ShareProfileService } from './ShareProfile.service';
import { VerificationModule } from '../verification/verification.module';

@Module({
	imports: [PrismaModule, VerificationModule],
	controllers: [ShareProfileController],
	providers: [ShareProfileService],
	exports: [ShareProfileService],
})
export class ShareProfileModule {}
