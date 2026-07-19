import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { CommunityManagerController } from './community-manager.controller';
import { CommunityManagerService } from './community-manager.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
	imports: [
		PrismaModule,
		JwtModule.register({
			secret: process.env.JWT_SECRET,
			signOptions: { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
		}),
	],
	controllers: [CommunityManagerController],
	providers: [CommunityManagerService],
	exports: [CommunityManagerService],
})
export class CommunityManagerModule {}
