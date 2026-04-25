import { Controller, Post, Get, Param, Body, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { InviteService } from './invite.service';

@Controller('invite')
export class InviteController {
  constructor(private readonly inviteService: InviteService) {}

  // POST /invite/send — CREATOR only
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CREATOR)
  @Post('send')
  sendInvite(@Request() req, @Body() body) {
    return this.inviteService.sendInvite(req.user.userId, body);
  }

  // POST /invite/accept — public (candidate not yet authenticated)
  @Post('accept')
  acceptInvite(@Body() body) {
    return this.inviteService.acceptInvite(body);
  }

  // GET /invite/:token — public (validate before showing accept form)
  @Get(':token')
  validateToken(@Param('token') token: string) {
    return this.inviteService.validateToken(token);
  }
}
