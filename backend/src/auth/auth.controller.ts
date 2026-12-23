import { Controller, Post, Get, Body, UseGuards, Req, Res, Param, BadRequestException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { Roles } from './roles.decorator';
import { Role } from './roles.enum';
import { SignupSelfDto } from './dto/signup-self.dto';
import { SignupCreatorDto } from './dto/signup-creator.dto';
import { SignupVendorDto } from './dto/signup-vendor.dto';
import { SendPublicOtpDto, VerifyPublicOtpDto } from './dto/public-otp.dto';
import { Throttle } from '@nestjs/throttler';
import { IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { AllowDesktop } from '../security/allow-desktop.decorator';
import {
  ACCESS_TOKEN_COOKIE_NAME,
  clearAuthCookies,
  setCsrfCookie,
  shouldIssueAuthCookie,
} from './auth-cookie';
import { sessionMetaFromRequest } from './session-meta';
import type { AuthenticatedUser } from './jwt.strategy';

class LoginDto {
  @IsString()
  identifier!: string;

  @IsString()
  password!: string;

  @IsOptional()
  @IsString()
  phoneCountryCode?: string;
}

class WhatsAppLoginSendDto {
  @Matches(/^\+?\d{6,15}$/)
  phone!: string;

  @IsOptional()
  @IsString()
  phoneCountryCode?: string;
}

class WhatsAppLoginVerifyDto extends WhatsAppLoginSendDto {
  @Matches(/^\d{6}$/)
  code!: string;
}

class EmailLoginSendDto {
  @IsEmail()
  email!: string;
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

  @IsOptional()
  @IsString()
  @MaxLength(500)
  adminNotes?: string;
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

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
  ) {}

  // POST /auth/signup/check-contact — public, throttled availability check
  @AllowDesktop()
  @Post('signup/check-contact')
  @Throttle({ default: { limit: 30, ttl: 60 * 60 * 1000 } })
  checkSignupContact(@Body() body: CheckSignupContactDto) {
    return this.authService.checkSignupContactAvailability(body);
  }

  // POST /auth/signup/self — public, creates CANDIDATE user (OTP proofs required)
  @AllowDesktop()
  @Post('signup/self')
  @Throttle({ default: { limit: 60, ttl: 60 * 60 * 1000 } })
  signupSelf(@Body() body: SignupSelfDto, @Req() req: Request) {
    return this.authService.signupSelf(body, { meta: sessionMetaFromRequest(req) });
  }

  // POST /auth/signup/creator — public, creates CREATOR user (OTP proofs required)
  @AllowDesktop()
  @Post('signup/creator')
  @Throttle({ default: { limit: 60, ttl: 60 * 60 * 1000 } })
  signupCreator(@Body() body: SignupCreatorDto, @Req() req: Request) {
    return this.authService.signupCreator(body, sessionMetaFromRequest(req));
  }

  // POST /auth/signup/vendor — public business signup (OTP proof required)
  @AllowDesktop()
  @Post('signup/vendor')
  @Throttle({ default: { limit: 30, ttl: 60 * 60 * 1000 } })
  signupVendor(@Body() body: SignupVendorDto, @Req() req: Request) {
    return this.authService.signupVendor(body, sessionMetaFromRequest(req));
  }

  // POST /auth/login — public
  @Post('login')
  @Throttle({ default: { limit: 20, ttl: 15 * 60 * 1000 } })
  login(@Body() body: LoginDto, @Req() req: Request) {
    return this.authService.login(body, sessionMetaFromRequest(req));
  }

  // POST /auth/login/whatsapp/send — public consumer login OTP
  @AllowDesktop()
  @Post('login/whatsapp/send')
  @Throttle({ default: { limit: 5, ttl: 10 * 60 * 1000 } })
  sendWhatsAppLoginOtp(@Body() body: WhatsAppLoginSendDto) {
    return this.authService.sendWhatsAppLoginOtp(body);
  }

  // POST /auth/login/whatsapp/verify — verifies OTP and returns a login session
  @AllowDesktop()
  @Post('login/whatsapp/verify')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  verifyWhatsAppLoginOtp(@Body() body: WhatsAppLoginVerifyDto, @Req() req: Request) {
    return this.authService.verifyWhatsAppLoginOtp(body, sessionMetaFromRequest(req));
  }

  // POST /auth/login/email/send — public consumer login OTP
  @Post('login/email/send')
  @Throttle({ default: { limit: 5, ttl: 10 * 60 * 1000 } })
  sendEmailLoginOtp(@Body() body: EmailLoginSendDto) {
    return this.authService.sendEmailLoginOtp(body);
  }

  // POST /auth/login/email/verify — verifies OTP and returns a login session
  @Post('login/email/verify')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  verifyEmailLoginOtp(@Body() body: EmailLoginVerifyDto, @Req() req: Request) {
    return this.authService.verifyEmailLoginOtp(body, sessionMetaFromRequest(req));
  }

  // POST /auth/admin/login — public, but only accepts ADMIN credentials
  @AllowDesktop()
  @Post('admin/login')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  adminLogin(@Body() body: LoginDto, @Req() req: Request) {
    return this.authService.adminLogin(body, sessionMetaFromRequest(req));
  }

  // POST /auth/staff/login — public, but only accepts STAFF credentials
  @AllowDesktop()
  @Post('staff/login')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  staffLogin(@Body() body: LoginDto, @Req() req: Request) {
    return this.authService.staffLogin(body, sessionMetaFromRequest(req));
  }

  // POST /auth/community/login — public, but only accepts COMMUNITY_MANAGER credentials
  @AllowDesktop()
  @Post('community/login')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  communityManagerLogin(@Body() body: LoginDto, @Req() req: Request) {
    return this.authService.communityManagerLogin(body, sessionMetaFromRequest(req));
  }

  // POST /auth/logout — revoke current device session + clear cookies
  @AllowDesktop()
  @Post('logout')
  @Throttle({ default: { limit: 30, ttl: 15 * 60 * 1000 } })
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.authService.logoutCurrentSession(req);
    clearAuthCookies(res);
    return { ok: true };
  }

  // GET /auth/sessions — list active devices for the current user
  @AllowDesktop()
  @UseGuards(JwtAuthGuard)
  @Get('sessions')
  @Throttle({ default: { limit: 60, ttl: 15 * 60 * 1000 } })
  listSessions(@Req() req: Request) {
    const user = req.user as AuthenticatedUser;
    return this.authService.listSessions(user.userId, user.sessionId);
  }

  // DELETE /auth/sessions/others — revoke every device except this one
  @AllowDesktop()
  @UseGuards(JwtAuthGuard)
  @Post('sessions/revoke-others')
  @Throttle({ default: { limit: 20, ttl: 15 * 60 * 1000 } })
  revokeOtherSessions(@Req() req: Request) {
    const user = req.user as AuthenticatedUser;
    return this.authService.revokeOtherSessions(user.userId, user.sessionId);
  }

  // DELETE /auth/sessions/:id — revoke one device
  @AllowDesktop()
  @UseGuards(JwtAuthGuard)
  @Post('sessions/:id/revoke')
  @Throttle({ default: { limit: 30, ttl: 15 * 60 * 1000 } })
  revokeSession(@Req() req: Request, @Param('id') sessionId: string) {
    const user = req.user as AuthenticatedUser;
    return this.authService.revokeSession(user.userId, sessionId);
  }

  // POST /auth/refresh — rotate access (+ refresh) from HttpOnly refresh cookie
  @AllowDesktop()
  @Post('refresh')
  @Throttle({ default: { limit: 60, ttl: 15 * 60 * 1000 } })
  refresh(@Req() req: Request) {
    return this.authService.refreshSession(req);
  }

  // GET /auth/csrf — mint/refresh readable CSRF cookie when access cookie is present
  @AllowDesktop()
  @Get('csrf')
  @Throttle({ default: { limit: 60, ttl: 15 * 60 * 1000 } })
  issueCsrf(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    if (!shouldIssueAuthCookie()) {
      return { ok: true, csrf: null };
    }
    if (!req.cookies?.[ACCESS_TOKEN_COOKIE_NAME]) {
      return { ok: true, csrf: null };
    }
    const csrf = setCsrfCookie(res);
    return { ok: true, csrf };
  }

  // POST /auth/otp/send — public pre-signup only (EMAIL_VERIFY / PHONE_VERIFY)
  @AllowDesktop()
  @Post('otp/send')
  @Throttle({ default: { limit: 10, ttl: 10 * 60 * 1000 } })
  sendOtp(@Body() body: SendPublicOtpDto) {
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
  forgotPassword(@Body() body: ForgotPasswordDto) {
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
