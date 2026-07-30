import { Controller, Post, Get, Param, Body, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { InviteService } from './invite.service';
import { SendInviteDto } from './dto/send-invite.dto';
import { AcceptInviteDto } from './dto/accept-invite.dto';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { InviteOtpSendDto } from './dto/invite-otp-send.dto';
import { InviteOtpVerifyDto } from './dto/invite-otp-verify.dto';
import { Throttle } from '@nestjs/throttler';
import { VerificationAccessGuard } from '../verification/verification-access.guard';
import { AllowDesktop } from '../security/allow-desktop.decorator';

@Controller('invite')
export class InviteController {
  constructor(private readonly inviteService: InviteService) {}

  // POST /invite/send — CREATOR only (matching unlock required)
  @UseGuards(JwtAuthGuard, RolesGuard, VerificationAccessGuard)
  @Roles(Role.CREATOR)
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  @Post('send')
  sendInvite(
    @Request() req: { user: AuthenticatedUser },
    @Body() body: SendInviteDto,
  ) {
    return this.inviteService.sendInvite(req.user.userId, body);
  }

  // POST /invite/resend — CREATOR only, no verification gate (post-signup handoff)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CREATOR)
  @Throttle({ default: { limit: 5, ttl: 15 * 60 * 1000 } })
  @Post('resend')
  resendMyInvite(
    @Request() req: { user: AuthenticatedUser },
    @Body() body: { profileId?: string },
  ) {
    return this.inviteService.resendMyInvite(req.user.userId, body?.profileId);
  }

  // POST /invite/accept — public (candidate not yet authenticated)
  @AllowDesktop()
  @Post('accept')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  acceptInvite(@Body() body: AcceptInviteDto) {
    return this.inviteService.acceptInvite(body);
  }

  // POST /invite/otp/send — public
  @AllowDesktop()
  @Post('otp/send')
  @Throttle({ default: { limit: 8, ttl: 10 * 60 * 1000 } })
  sendInviteOtp(@Body() body: InviteOtpSendDto) {
    return this.inviteService.sendInviteOtp(body.token, body.channel || 'EMAIL');
  }

  // POST /invite/otp/verify — public
  @AllowDesktop()
  @Post('otp/verify')
  @Throttle({ default: { limit: 12, ttl: 15 * 60 * 1000 } })
  verifyInviteOtp(@Body() body: InviteOtpVerifyDto) {
    return this.inviteService.verifyInviteOtp(body.token, body.code, body.channel || 'EMAIL');
  }

  // GET /invite/:token — public (validate before showing accept form)
  @AllowDesktop()
  @Get(':token')
  @Throttle({ default: { limit: 60, ttl: 60 * 1000 } })
  validateToken(@Param('token') token: string) {
    return this.inviteService.validateToken(token);
  }
}
