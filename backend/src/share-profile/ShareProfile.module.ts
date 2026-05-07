import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { ShareProfileController } from './ShareProfile.controller';
import { ShareProfileService } from './ShareProfile.service';

@Module({
	imports: [PrismaModule],
	controllers: [ShareProfileController],
	providers: [ShareProfileService],
})
export class ShareProfileModule {}
