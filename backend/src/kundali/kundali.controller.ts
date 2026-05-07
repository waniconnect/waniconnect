import { Controller, Get, Param, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { RolesGuard } from '../auth/roles.guard';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { KundaliService } from './kundali.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('kundali')
export class KundaliController {
  constructor(private readonly kundaliService: KundaliService) {}

  @Get('match/profile/:profileId')
  @Roles(Role.CREATOR, Role.CANDIDATE)
  getMatchForProfile(
    @Param('profileId') profileId: string,
    @Request() req: { user: AuthenticatedUser },
  ) {
    return this.kundaliService.getMatchForProfile(req.user, profileId);
  }
}
