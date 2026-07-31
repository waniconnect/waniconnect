import { Controller, Post, Body, UseGuards, Req, Get, BadRequestException } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { Roles } from './roles.decorator';
import { Role } from './roles.enum';
import { SignupSelfDto } from './dto/signup-self.dto';
import { SignupCreatorDto } from './dto/signup-creator.dto';
import { SendPublicOtpDto, VerifyPublicOtpDto } from './dto/public-otp.dto';
import { Throttle } from '@nestjs/throttler';
import { IsEmail, IsIn, IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { TurnstileService } from '../security/turnstile.service';
import { AllowDesktop } from '../security/allow-desktop.decorator';

class LoginDto {
  @IsString()
  identifier!: string;

  @IsString()
  password!: string;

  @IsOptional()
  @IsString()
  phoneCountryCode?: string;

  @IsOptional()
  @IsString()
  captchaToken?: string;
}

class WhatsAppLoginSendDto {
  @Matches(/^\+?\d{6,15}$/)
  phone!: string;

  @IsOptional()
  @IsString()
  phoneCountryCode?: string;

  @IsOptional()
  @IsString()
  captchaToken?: string;
}

class WhatsAppLoginVerifyDto extends WhatsAppLoginSendDto {
  @Matches(/^\d{6}$/)
  code!: string;
}

class EmailLoginSendDto {
  @IsEmail()
  email!: string;

  @IsOptional()
  @IsString()
  captchaToken?: string;
}

class EmailLoginVerifyDto extends EmailLoginSendDto {
  @Matches(/^\d{6}$/)
  code!: string;
}

class ForgotPasswordDto {
  @IsString()
  identifier!: string;

  @IsOptional()
  @IsString()
  phoneCountryCode?: string;

  @IsOptional()
  @IsIn(['email', 'whatsapp'])
  channel?: 'email' | 'whatsapp';

  @IsOptional()
  @IsString()
  captchaToken?: string;
}

class ResetPasswordDto {
  @IsString()
  identifier!: string;

  @IsOptional()
  @IsString()
  phoneCountryCode?: string;

  @IsOptional()
  @IsIn(['email', 'whatsapp'])
  channel?: 'email' | 'whatsapp';

  @Matches(/^\d{6}$/)
  code!: string;

  @IsString()
  @MinLength(8)
  newPassword!: string;
}

class CreateStaffDto {
  @IsString()
  @MinLength(2)
  fullName!: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @Matches(/^\+?\d{6,15}$/)
  phone?: string;

  @IsString()
  @MinLength(8)
  password!: string;
}

class CheckSignupContactDto {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @Matches(/^\+?\d{6,15}$/)
  phone?: string;

  @IsOptional()
  @IsString()
  phoneCountryCode?: string;

  @IsOptional()
  @IsString()
  emailProof?: string;

  @IsOptional()
  @IsString()
  phoneProof?: string;
}

function clientIp(req: Request): string | undefined {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0]?.trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].split(',')[0]?.trim();
  }
  return req.ip;
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly turnstile: TurnstileService,
  ) {}

  // GET /auth/turnstile/config — public site key for the widget (safe to expose)
  @AllowDesktop()
  @Get('turnstile/config')
  @Throttle({ default: { limit: 60, ttl: 60 * 1000 } })
  turnstileConfig() {
    return this.turnstile.getPublicConfig();
  }

  // POST /auth/signup/check-contact — public, throttled availability check
  @AllowDesktop()
  @Post('signup/check-contact')
  @Throttle({ default: { limit: 20, ttl: 60 * 60 * 1000 } })
  checkSignupContact(@Body() body: CheckSignupContactDto) {
    return this.authService.checkSignupContactAvailability(body);
  }

  // POST /auth/signup/self — public, creates CANDIDATE user (OTP proofs required)
  @AllowDesktop()
  @Post('signup/self')
  @Throttle({ default: { limit: 5, ttl: 60 * 60 * 1000 } })
  signupSelf(@Body() body: SignupSelfDto) {
    return this.authService.signupSelf(body);
  }

  // POST /auth/signup/creator — public, creates CREATOR user (OTP proofs required)
  @AllowDesktop()
  @Post('signup/creator')
  @Throttle({ default: { limit: 5, ttl: 60 * 60 * 1000 } })
  signupCreator(@Body() body: SignupCreatorDto) {
    return this.authService.signupCreator(body);
  }

  // POST /auth/login — public
  @Post('login')
  @Throttle({ default: { limit: 20, ttl: 15 * 60 * 1000 } })
  async login(@Body() body: LoginDto, @Req() req: Request) {
    await this.turnstile.assertValid(body.captchaToken, clientIp(req));
    return this.authService.login(body);
  }

  // POST /auth/login/whatsapp/send — public consumer login OTP
  @Post('login/whatsapp/send')
  @Throttle({ default: { limit: 5, ttl: 10 * 60 * 1000 } })
  async sendWhatsAppLoginOtp(@Body() body: WhatsAppLoginSendDto, @Req() req: Request) {
    await this.turnstile.assertValid(body.captchaToken, clientIp(req));
    return this.authService.sendWhatsAppLoginOtp(body);
  }

  // POST /auth/login/whatsapp/verify — verifies OTP and returns a login session
  @Post('login/whatsapp/verify')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  verifyWhatsAppLoginOtp(@Body() body: WhatsAppLoginVerifyDto) {
    return this.authService.verifyWhatsAppLoginOtp(body);
  }

  // POST /auth/login/email/send — public consumer login OTP
  @Post('login/email/send')
  @Throttle({ default: { limit: 5, ttl: 10 * 60 * 1000 } })
  async sendEmailLoginOtp(@Body() body: EmailLoginSendDto, @Req() req: Request) {
    await this.turnstile.assertValid(body.captchaToken, clientIp(req));
    return this.authService.sendEmailLoginOtp(body);
  }

  // POST /auth/login/email/verify — verifies OTP and returns a login session
  @Post('login/email/verify')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  verifyEmailLoginOtp(@Body() body: EmailLoginVerifyDto) {
    return this.authService.verifyEmailLoginOtp(body);
  }

  // POST /auth/admin/login — public, but only accepts ADMIN credentials
  @AllowDesktop()
  @Post('admin/login')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  async adminLogin(@Body() body: LoginDto, @Req() req: Request) {
    await this.turnstile.assertValid(body.captchaToken, clientIp(req));
    return this.authService.adminLogin(body);
  }

  // POST /auth/staff/login — public, but only accepts STAFF credentials
  @AllowDesktop()
  @Post('staff/login')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  async staffLogin(@Body() body: LoginDto, @Req() req: Request) {
    await this.turnstile.assertValid(body.captchaToken, clientIp(req));
    return this.authService.staffLogin(body);
  }

  // POST /auth/community/login — public, but only accepts COMMUNITY_MANAGER credentials
  @AllowDesktop()
  @Post('community/login')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  async communityManagerLogin(@Body() body: LoginDto, @Req() req: Request) {
    await this.turnstile.assertValid(body.captchaToken, clientIp(req));
    return this.authService.communityManagerLogin(body);
  }

  // POST /auth/otp/send — public pre-signup only (EMAIL_VERIFY / PHONE_VERIFY)
  @AllowDesktop()
  @Post('otp/send')
  @Throttle({ default: { limit: 10, ttl: 10 * 60 * 1000 } })
  async sendOtp(@Body() body: SendPublicOtpDto, @Req() req: Request) {
    await this.turnstile.assertValid(body.captchaToken, clientIp(req));
    return this.authService.sendOtp(body);
  }

  // POST /auth/otp/verify — public pre-signup; returns signupProof
  @AllowDesktop()
  @Post('otp/verify')
  @Throttle({ default: { limit: 20, ttl: 15 * 60 * 1000 } })
  verifyOtp(@Body() body: VerifyPublicOtpDto) {
    return this.authService.verifyOtp(body);
  }

  // POST /auth/forgot-password — public, sends PASSWORD_RESET OTP by email or WhatsApp
  @AllowDesktop()
  @Post('forgot-password')
  @Throttle({ default: { limit: 5, ttl: 10 * 60 * 1000 } })
  async forgotPassword(@Body() body: ForgotPasswordDto, @Req() req: Request) {
    await this.turnstile.assertValid(body.captchaToken, clientIp(req));
    return this.authService.sendPasswordResetOtp(body);
  }

  // POST /auth/reset-password — public, verifies OTP + sets new password atomically
  @AllowDesktop()
  @Post('reset-password')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  resetPassword(@Body() body: ResetPasswordDto) {
    return this.authService.resetPassword(body);
  }

  // POST /auth/email/verify — public; confirms email from verification link token
  @AllowDesktop()
  @Post('email/verify')
  @Throttle({ default: { limit: 30, ttl: 15 * 60 * 1000 } })
  verifyEmailLink(@Body() body: { token?: string }) {
    return this.authService.verifyEmailByToken(String(body?.token || ''));
  }

  // POST /auth/email/verification/resend — logged-in; issues a new 7-day link
  @AllowDesktop()
  @UseGuards(JwtAuthGuard)
  @Post('email/verification/resend')
  @Throttle({ default: { limit: 5, ttl: 10 * 60 * 1000 } })
  resendEmailVerification(@Req() req: Request) {
    const user = req.user as { userId?: string; id?: string };
    const userId = user?.userId || user?.id;
    if (!userId) throw new BadRequestException('Unauthorized');
    return this.authService.resendEmailVerification(userId);
  }

  // POST /auth/staff/create — ADMIN only, creates a STAFF user
  @AllowDesktop()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('staff/create')
  createStaff(@Body() body: CreateStaffDto) {
    return this.authService.createStaffUser(body);
  }

}
