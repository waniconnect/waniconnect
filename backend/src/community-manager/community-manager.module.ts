import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { CommunityManagerController } from './community-manager.controller';
import { CommunityManagerService } from './community-manager.service';
import { PrismaModule } from '../prisma/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AuthModule } from '../auth/auth.module';
import { getAccessTokenExpiresIn } from '../auth/auth-cookie';

@Module({
	imports: [
		PrismaModule,
		NotificationsModule,
		AuthModule,
		JwtModule.register({
			secret: process.env.JWT_SECRET,
			signOptions: { expiresIn: getAccessTokenExpiresIn() },
		}),
	],
	controllers: [CommunityManagerController],
	providers: [CommunityManagerService],
	exports: [CommunityManagerService],
})
export class CommunityManagerModule {}
