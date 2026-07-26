import { Controller, Get, Param, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { RolesGuard } from '../auth/roles.guard';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { KundaliService } from './kundali.service';
import { VerificationAccessGuard } from '../verification/verification-access.guard';
import { MatchingEssentialsGuard } from '../verification/matching-essentials.guard';
import { Throttle } from '@nestjs/throttler';

@UseGuards(JwtAuthGuard, RolesGuard, VerificationAccessGuard, MatchingEssentialsGuard)
@Throttle({ default: { limit: 20, ttl: 60 * 1000 } })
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
