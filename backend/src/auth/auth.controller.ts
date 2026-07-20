import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { Roles } from './roles.decorator';
import { Role } from './roles.enum';
import { SignupSelfDto } from './dto/signup-self.dto';
import { SignupCreatorDto } from './dto/signup-creator.dto';
import { Throttle } from '@nestjs/throttler';

type LoginDto = {
  identifier: string;
  password: string;
};

type SendOtpDto = {
  phone?: string;
  phoneCountryCode?: string;
  email?: string;
  userId?: string;
  purpose?: 'EMAIL_VERIFY' | 'PHONE_VERIFY' | 'INVITE_ACCEPT' | 'PASSWORD_RESET';
};

type VerifyOtpDto = {
  phone?: string;
  phoneCountryCode?: string;
  email?: string;
  userId?: string;
  code: string;
  purpose?: 'EMAIL_VERIFY' | 'PHONE_VERIFY' | 'INVITE_ACCEPT' | 'PASSWORD_RESET';
};

type ForgotPasswordDto = {
  identifier: string;
};

type ResetPasswordDto = {
  identifier: string;
  code: string;
  newPassword: string;
};

type CreateStaffDto = {
  fullName: string;
  email?: string;
  phone?: string;
  password: string;
};

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
  ) {}

  // POST /auth/signup/self — public, creates CANDIDATE user
  @Post('signup/self')
  @Throttle({ default: { limit: 5, ttl: 60 * 60 * 1000 } })
  signupSelf(@Body() body: SignupSelfDto) {
    return this.authService.signupSelf(body);
  }

  // POST /auth/signup/creator — public, creates CREATOR user
  @Post('signup/creator')
  @Throttle({ default: { limit: 5, ttl: 60 * 60 * 1000 } })
  signupCreator(@Body() body: SignupCreatorDto) {
    return this.authService.signupCreator(body);
  }

  // POST /auth/login — public
  @Post('login')
  @Throttle({ default: { limit: 20, ttl: 15 * 60 * 1000 } })
  login(@Body() body: LoginDto) {
    return this.authService.login(body);
  }

  // POST /auth/admin/login — public, but only accepts ADMIN credentials
  @Post('admin/login')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  adminLogin(@Body() body: LoginDto) {
    return this.authService.adminLogin(body);
  }

  // POST /auth/staff/login — public, but only accepts STAFF credentials
  @Post('staff/login')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  staffLogin(@Body() body: LoginDto) {
    return this.authService.staffLogin(body);
  }

  // POST /auth/community/login — public, but only accepts COMMUNITY_MANAGER credentials
  @Post('community/login')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  communityManagerLogin(@Body() body: LoginDto) {
    return this.authService.communityManagerLogin(body);
  }

  // POST /auth/otp/send — public
  @Post('otp/send')
  @Throttle({ default: { limit: 10, ttl: 10 * 60 * 1000 } })
  sendOtp(@Body() body: SendOtpDto) {
    return this.authService.sendOtp(body);
  }

  // POST /auth/otp/verify — public, marks OTP used (email verification)
  @Post('otp/verify')
  @Throttle({ default: { limit: 20, ttl: 15 * 60 * 1000 } })
  verifyOtp(@Body() body: VerifyOtpDto) {
    return this.authService.verifyOtp(body);
  }

  // POST /auth/forgot-password — public, sends PASSWORD_RESET OTP to email only
  @Post('forgot-password')
  @Throttle({ default: { limit: 5, ttl: 10 * 60 * 1000 } })
  forgotPassword(@Body() body: ForgotPasswordDto) {
    return this.authService.sendPasswordResetOtp(body);
  }

  // POST /auth/reset-password — public, verifies OTP + sets new password atomically
  @Post('reset-password')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  resetPassword(@Body() body: ResetPasswordDto) {
    return this.authService.resetPassword(body);
  }

  // POST /auth/staff/create — ADMIN only, creates a STAFF user
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('staff/create')
  createStaff(@Body() body: CreateStaffDto) {
    return this.authService.createStaffUser(body);
  }

}
