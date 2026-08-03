import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { CompaniesModule } from '../companies/companies.module';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';
import { VerificationModule } from '../verification/verification.module';

@Module({
	imports: [PrismaModule, VerificationModule, CompaniesModule],
	controllers: [ProfileController],
	providers: [ProfileService],
	exports: [ProfileService],
})
export class ProfileModule {}
