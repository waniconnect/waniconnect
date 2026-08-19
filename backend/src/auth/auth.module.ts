import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { PrismaModule } from '../prisma/prisma.module';
import { ReferralModule } from '../referral/referral.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthSessionService } from './auth-session.service';
import { JwtStrategy } from './jwt.strategy';
import { RolesGuard } from './roles.guard';
import { getAccessTokenExpiresIn } from './auth-cookie';

@Module({
	imports: [
		PrismaModule,
		ReferralModule,
		PassportModule,
		JwtModule.register({
			secret: process.env.JWT_SECRET,
			signOptions: { expiresIn: getAccessTokenExpiresIn() },
		}),
	],
	controllers: [AuthController],
	providers: [AuthService, AuthSessionService, JwtStrategy, RolesGuard],
	exports: [AuthService, AuthSessionService],
})
export class AuthModule {}
