import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { InviteController } from './invite.controller';
import { InviteService } from './invite.service';
import { VerificationModule } from '../verification/verification.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
	imports: [PrismaModule, VerificationModule, NotificationsModule],
	controllers: [InviteController],
	providers: [InviteService],
	exports: [InviteService],
})
export class InviteModule {}
