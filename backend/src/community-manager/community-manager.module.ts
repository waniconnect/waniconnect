import { Module } from '@nestjs/common';
import { JwtModule, JwtSignOptions } from '@nestjs/jwt';
import { CommunityManagerController } from './community-manager.controller';
import { CommunityManagerService } from './community-manager.service';
import { PrismaModule } from '../prisma/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AuthModule } from '../auth/auth.module';

const jwtExpiresIn = (process.env.JWT_EXPIRES_IN || '7d') as JwtSignOptions['expiresIn'];

@Module({
	imports: [
		PrismaModule,
		NotificationsModule,
		AuthModule,
		JwtModule.register({
			secret: process.env.JWT_SECRET,
			signOptions: { expiresIn: jwtExpiresIn },
		}),
	],
	controllers: [CommunityManagerController],
	providers: [CommunityManagerService],
	exports: [CommunityManagerService],
})
export class CommunityManagerModule {}
