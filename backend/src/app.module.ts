import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { InviteModule } from './invite/invite.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProfileModule } from './profile/profile.module';
import { EmailModule } from './email/email.module';
import { WhatsAppModule } from './whatsapp/whatsapp.module';
import { SearchModule } from './search/search.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { InteractionsModule } from './interactions/interactions.module';
import { NotificationsModule } from './notifications/notifications.module';
import { SettingsModule } from './settings/settings.module';
import { ReportsModule } from './reports/reports.module';
import { BlocksModule } from './blocks/blocks.module';
import { ChatModule } from './chat/chat.module';
import { KundaliModule } from './kundali/kundali.module';
import { AdminModule } from './admin/admin.module';
import { StaffModule } from './staff/staff.module';
import { ShareProfileModule } from './share-profile/ShareProfile.module';
import { UploadModule } from './upload/upload.module';
import { CommunityManagerModule } from './community-manager/community-manager.module';

@Module({
	imports: [
		PrismaModule,
		EmailModule,
		WhatsAppModule,
		AuthModule,
		ProfileModule,
		InviteModule,
		SearchModule,
		DashboardModule,
		InteractionsModule,
		NotificationsModule,
		SettingsModule,
		ReportsModule,
		BlocksModule,
		ChatModule,
		KundaliModule,
		AdminModule,
		StaffModule,
		ShareProfileModule,
		UploadModule,
		CommunityManagerModule,
	],
})
export class AppModule {}
