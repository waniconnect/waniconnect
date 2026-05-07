import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from '../prisma/prisma.module';
import { NotificationsController } from './notifications.controller';
import { NotificationsGateway } from './notifications.gateway';
import { NotificationsService } from './notifications.service';
import { PushNotificationsService } from './push-notifications.service';

@Module({
	imports: [
		PrismaModule,
		JwtModule.register({ secret: process.env.JWT_SECRET }),
	],
	controllers: [NotificationsController],
	providers: [NotificationsGateway, NotificationsService, PushNotificationsService],
	exports: [NotificationsGateway, NotificationsService],
})
export class NotificationsModule {}
