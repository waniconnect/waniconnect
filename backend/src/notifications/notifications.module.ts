import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthModule } from '../auth/auth.module';
import { ChatCryptoService } from '../chat/chat-crypto.service';
import { PrismaModule } from '../prisma/prisma.module';
import { NotificationsController } from './notifications.controller';
import { NotificationsGateway } from './notifications.gateway';
import { NotificationsService } from './notifications.service';
import { PushNotificationsService } from './push-notifications.service';
import { FcmPushService } from './fcm-push.service';

@Module({
	imports: [
		PrismaModule,
		AuthModule,
		JwtModule.register({ secret: process.env.JWT_SECRET }),
	],
	controllers: [NotificationsController],
	providers: [
		NotificationsGateway,
		NotificationsService,
		PushNotificationsService,
		FcmPushService,
		ChatCryptoService,
	],
	exports: [NotificationsGateway, NotificationsService],
})
export class NotificationsModule {}
