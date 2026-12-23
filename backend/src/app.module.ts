import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { AuthCookieInterceptor } from './auth/auth-cookie.interceptor';
import { CsrfGuard } from './auth/csrf.guard';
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
import { VerificationModule } from './verification/verification.module';
import { BiodataImportModule } from './biodata-import/biodata-import.module';
import { SecurityModule } from './security/security.module';
import { CompaniesModule } from './companies/companies.module';
import { LocationsModule } from './locations/locations.module';
import { PlayEarlyAccessModule } from './play-early-access/play-early-access.module';
import { UsernameModule } from './username/username.module';
import { WeddingModule } from './wedding/wedding.module';
import { VendorsModule } from './vendors/vendors.module';
import { MobileDeviceGuard } from './security/mobile-device.guard';

@Module({
	imports: [
		ScheduleModule.forRoot(),
		ThrottlerModule.forRoot([
			{
				name: 'default',
				ttl: 60_000,
				limit: 120,
			},
		]),
		PrismaModule,
		SecurityModule,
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
		VerificationModule,
		BiodataImportModule,
		CompaniesModule,
		LocationsModule,
		PlayEarlyAccessModule,
		UsernameModule,
		WeddingModule,
		VendorsModule,
	],
	providers: [
		{
			provide: APP_GUARD,
			useClass: ThrottlerGuard,
		},
		{
			provide: APP_GUARD,
			useClass: MobileDeviceGuard,
		},
		{
			provide: APP_GUARD,
			useClass: CsrfGuard,
		},
		{
			provide: APP_INTERCEPTOR,
			useClass: AuthCookieInterceptor,
		},
	],
})
export class AppModule {}
