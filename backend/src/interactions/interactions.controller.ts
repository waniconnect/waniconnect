import { Body, Controller, Get, Param, Patch, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { RolesGuard } from '../auth/roles.guard';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { SetInteractionDto } from './dto/set-interaction.dto';
import { InteractionsService } from './interactions.service';
import { VerificationAccessGuard } from '../verification/verification-access.guard';
import { MatchingEssentialsGuard } from '../verification/matching-essentials.guard';
import { Throttle } from '@nestjs/throttler';

@UseGuards(JwtAuthGuard, RolesGuard, VerificationAccessGuard, MatchingEssentialsGuard)
@Throttle({ default: { limit: 60, ttl: 60 * 1000 } })
@Controller('interactions')
export class InteractionsController {
  constructor(private readonly interactionsService: InteractionsService) {}

  @Get('pending')
  @Roles(Role.CREATOR, Role.CANDIDATE)
  listPendingInterests(@Request() req: { user: AuthenticatedUser }) {
    return this.interactionsService.listPendingInterests(req.user);
  }

  @Get('matches')
  @Roles(Role.CREATOR, Role.CANDIDATE)
  listMyMatches(@Request() req: { user: AuthenticatedUser }) {
    return this.interactionsService.listMyMatches(req.user);
  }

  @Get('profile/:profileId')
  @Roles(Role.CREATOR, Role.CANDIDATE)
  getProfileInteractionStatus(
    @Param('profileId') profileId: string,
    @Request() req: { user: AuthenticatedUser },
  ) {
    return this.interactionsService.getProfileInteractionStatus(req.user, profileId);
  }

  @Patch('profile/:profileId')
  @Roles(Role.CREATOR, Role.CANDIDATE)
  setProfileInteraction(
    @Param('profileId') profileId: string,
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: SetInteractionDto,
  ) {
    return this.interactionsService.setProfileInteraction(req.user, profileId, dto);
  }
}