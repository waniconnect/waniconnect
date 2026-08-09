import { Module, forwardRef } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { CompaniesModule } from '../companies/companies.module';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';
import { AboutMeAiService } from './about-me-ai.service';
import { ProfileAssistAiService } from './profile-assist-ai.service';
import { VerificationModule } from '../verification/verification.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { UploadModule } from '../upload/upload.module';

@Module({
	imports: [
		PrismaModule,
		forwardRef(() => VerificationModule),
		CompaniesModule,
		NotificationsModule,
		UploadModule,
	],
	controllers: [ProfileController],
	providers: [ProfileService, AboutMeAiService, ProfileAssistAiService],
	exports: [ProfileService],
})
export class ProfileModule {}
