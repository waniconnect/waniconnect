import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { Roles } from './roles.decorator';
import { Role } from './roles.enum';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // POST /auth/signup/self — public, creates CANDIDATE user
  @Post('signup/self')
  signupSelf(@Body() body) {
    return this.authService.signupSelf(body);
  }

  // POST /auth/signup/creator — public, creates CREATOR user
  @Post('signup/creator')
  signupCreator(@Body() body) {
    return this.authService.signupCreator(body);
  }

  // POST /auth/login — public
  @Post('login')
  login(@Body() body) {
    return this.authService.login(body);
  }

  // POST /auth/otp/send — public
  @Post('otp/send')
  sendOtp(@Body() body) {
    return this.authService.sendOtp(body);
  }

  // POST /auth/otp/verify — public
  @Post('otp/verify')
  verifyOtp(@Body() body) {
    return this.authService.verifyOtp(body);
  }

  // POST /auth/staff/create — ADMIN only, creates a STAFF user
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post('staff/create')
  createStaff(@Body() body) {
    return this.authService.createStaffUser(body);
  }
}
