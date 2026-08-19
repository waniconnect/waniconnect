import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { VerificationModule } from '../verification/verification.module';
import { UsernameController } from './username.controller';
import { UsernameService } from './username.service';

@Module({
	imports: [PrismaModule, VerificationModule],
	controllers: [UsernameController],
	providers: [UsernameService],
	exports: [UsernameService],
})
export class UsernameModule {}
