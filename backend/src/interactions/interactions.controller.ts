import { Body, Controller, Get, Param, Patch, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { RolesGuard } from '../auth/roles.guard';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { SetInteractionDto } from './dto/set-interaction.dto';
import { InteractionsService } from './interactions.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('interactions')
export class InteractionsController {
  constructor(private readonly interactionsService: InteractionsService) {}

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