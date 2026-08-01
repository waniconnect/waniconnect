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
import { InviteEmailVerifyDto } from './dto/invite-email-verify.dto';
import { InviteCreatorDto } from './dto/invite-creator.dto';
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

  // GET /invite/family — CANDIDATE family-manager status
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CANDIDATE)
  @Get('family')
  getFamilyAccess(@Request() req: { user: AuthenticatedUser }) {
    return this.inviteService.getFamilyAccess(req.user.userId);
  }

  // POST /invite/family — CANDIDATE invites one creator
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CANDIDATE)
  @Throttle({ default: { limit: 8, ttl: 15 * 60 * 1000 } })
  @Post('family')
  inviteCreator(
    @Request() req: { user: AuthenticatedUser },
    @Body() body: InviteCreatorDto,
  ) {
    return this.inviteService.inviteCreator(req.user.userId, body);
  }

  // POST /invite/family/cancel — cancel pending creator invite
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CANDIDATE)
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  @Post('family/cancel')
  cancelCreatorInvite(@Request() req: { user: AuthenticatedUser }) {
    return this.inviteService.cancelCreatorInvite(req.user.userId);
  }

  // POST /invite/family/remove-creator — hard-delete linked creator login
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CANDIDATE)
  @Throttle({ default: { limit: 5, ttl: 15 * 60 * 1000 } })
  @Post('family/remove-creator')
  removeCreator(@Request() req: { user: AuthenticatedUser }) {
    return this.inviteService.removeCreator(req.user.userId);
  }

  // POST /invite/accept — public (invitee not yet authenticated)
  @AllowDesktop()
  @Post('accept')
  @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000 } })
  acceptInvite(@Body() body: AcceptInviteDto) {
    return this.inviteService.acceptInvite(body);
  }

  // POST /invite/otp/send — EMAIL sends verify link; WHATSAPP sends OTP
  @AllowDesktop()
  @Post('otp/send')
  @Throttle({ default: { limit: 8, ttl: 10 * 60 * 1000 } })
  sendInviteOtp(@Body() body: InviteOtpSendDto) {
    return this.inviteService.sendInviteOtp(body.token, body.channel || 'EMAIL');
  }

  // POST /invite/otp/verify — WhatsApp OTP only (email uses /invite/email/verify)
  @AllowDesktop()
  @Post('otp/verify')
  @Throttle({ default: { limit: 12, ttl: 15 * 60 * 1000 } })
  verifyInviteOtp(@Body() body: InviteOtpVerifyDto) {
    return this.inviteService.verifyInviteOtp(body.token, body.code, body.channel || 'EMAIL');
  }

  // POST /invite/email/verify — signup-style link token
  @AllowDesktop()
  @Post('email/verify')
  @Throttle({ default: { limit: 20, ttl: 15 * 60 * 1000 } })
  verifyInviteEmail(@Body() body: InviteEmailVerifyDto) {
    return this.inviteService.verifyInviteEmailByToken(body.token);
  }

  // GET /invite/:token — public (validate before showing accept form)
  // Keep after /invite/family so "family" is not captured as a token.
  @AllowDesktop()
  @Get(':token')
  @Throttle({ default: { limit: 60, ttl: 60 * 1000 } })
  validateToken(@Param('token') token: string) {
    return this.inviteService.validateToken(token);
  }
}
