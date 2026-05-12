import { Controller, Get, Param, Post, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { RolesGuard } from '../auth/roles.guard';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { BlocksService } from './blocks.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('blocks')
export class BlocksController {
  constructor(private readonly blocksService: BlocksService) {}

  @Post('profile/:profileId/toggle')
  @Roles(Role.CREATOR, Role.CANDIDATE)
  toggleBlock(
    @Param('profileId') profileId: string,
    @Request() req: { user: AuthenticatedUser },
  ) {
    return this.blocksService.toggleBlock(req.user, profileId);
  }

  @Get('profile/:profileId/status')
  @Roles(Role.CREATOR, Role.CANDIDATE)
  getBlockStatus(
    @Param('profileId') profileId: string,
    @Request() req: { user: AuthenticatedUser },
  ) {
    return this.blocksService.getBlockStatus(req.user, profileId);
  }

  @Get('me')
  @Roles(Role.CREATOR, Role.CANDIDATE)
  getMyBlockedProfiles(@Request() req: { user: AuthenticatedUser }) {
    return this.blocksService.getMyBlockedProfiles(req.user);
  }
}
