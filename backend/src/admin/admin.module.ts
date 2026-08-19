import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { PrismaModule } from '../prisma/prisma.module';
import { VerificationModule } from '../verification/verification.module';
import { InviteModule } from '../invite/invite.module';
import { ChatModule } from '../chat/chat.module';
import { ReferralModule } from '../referral/referral.module';
import { CommunityCrmFeatureGuard } from '../community-manager/community-crm-feature.guard';

@Module({
  imports: [PrismaModule, VerificationModule, InviteModule, ChatModule, ReferralModule],
  controllers: [AdminController],
  providers: [AdminService, CommunityCrmFeatureGuard],
})
export class AdminModule {}
