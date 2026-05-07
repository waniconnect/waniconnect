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

@Controller('invite')
export class InviteController {
  constructor(private readonly inviteService: InviteService) {}

  // POST /invite/send — CREATOR only
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CREATOR)
  @Post('send')
  sendInvite(
    @Request() req: { user: AuthenticatedUser },
    @Body() body: SendInviteDto,
  ) {
    return this.inviteService.sendInvite(req.user.userId, body);
  }

  // POST /invite/accept — public (candidate not yet authenticated)
  @Post('accept')
  acceptInvite(@Body() body: AcceptInviteDto) {
    return this.inviteService.acceptInvite(body);
  }

  // POST /invite/otp/send — public
  @Post('otp/send')
  sendInviteOtp(@Body() body: InviteOtpSendDto) {
    return this.inviteService.sendInviteOtp(body.token);
  }

  // POST /invite/otp/verify — public
  @Post('otp/verify')
  verifyInviteOtp(@Body() body: InviteOtpVerifyDto) {
    return this.inviteService.verifyInviteOtp(body.token, body.code);
  }

  // GET /invite/:token — public (validate before showing accept form)
  @Get(':token')
  validateToken(@Param('token') token: string) {
    return this.inviteService.validateToken(token);
  }
}
