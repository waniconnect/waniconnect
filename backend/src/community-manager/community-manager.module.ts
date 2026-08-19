import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { CommunityManagerController } from './community-manager.controller';
import { CommunityManagerService } from './community-manager.service';
import { CommunityCrmFeatureGuard } from './community-crm-feature.guard';
import { PrismaModule } from '../prisma/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AuthModule } from '../auth/auth.module';
import { ReferralModule } from '../referral/referral.module';
import { ShareProfileModule } from '../share-profile/ShareProfile.module';
import { getAccessTokenExpiresIn } from '../auth/auth-cookie';

@Module({
	imports: [
		PrismaModule,
		NotificationsModule,
		AuthModule,
		ReferralModule,
		ShareProfileModule,
		JwtModule.register({
			secret: process.env.JWT_SECRET,
			signOptions: { expiresIn: getAccessTokenExpiresIn() },
		}),
	],
	controllers: [CommunityManagerController],
	providers: [CommunityManagerService, CommunityCrmFeatureGuard],
	exports: [CommunityManagerService],
})
export class CommunityManagerModule {}
