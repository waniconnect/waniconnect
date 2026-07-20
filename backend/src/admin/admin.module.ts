import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { PrismaModule } from '../prisma/prisma.module';
import { VerificationModule } from '../verification/verification.module';
import { InviteModule } from '../invite/invite.module';

@Module({
  imports: [PrismaModule, VerificationModule, InviteModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
