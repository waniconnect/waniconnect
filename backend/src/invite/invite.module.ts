import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { InviteController } from './invite.controller';
import { InviteService } from './invite.service';
import { VerificationModule } from '../verification/verification.module';

@Module({
	imports: [PrismaModule, VerificationModule],
	controllers: [InviteController],
	providers: [InviteService],
	exports: [InviteService],
})
export class InviteModule {}
