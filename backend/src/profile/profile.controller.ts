import { Controller, Get, Patch, Param, Body, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { ProfileService } from './profile.service';

/**
 * CREATOR and CANDIDATE can manage full profile (steps 2–5).
 * STAFF can only write step 1 (basic details) — enforced in service layer.
 * Viewing a profile is open to all authenticated users.
 */
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  // GET /profile/:id — any authenticated user
  @Get(':id')
  getProfile(@Param('id') id: string) {
    return this.profileService.findById(id);
  }

  // PATCH /profile/step2 — CREATOR or CANDIDATE only
  @Patch('step2')
  @Roles(Role.CREATOR, Role.CANDIDATE)
  updateStep2(@Request() req, @Body() body) {
    return this.profileService.updateStep2(req.user.userId, body);
  }

  // PATCH /profile/step3 — CREATOR or CANDIDATE only
  @Patch('step3')
  @Roles(Role.CREATOR, Role.CANDIDATE)
  updateStep3(@Request() req, @Body() body) {
    return this.profileService.updateStep3(req.user.userId, body);
  }

  // PATCH /profile/step4 — CREATOR or CANDIDATE only
  @Patch('step4')
  @Roles(Role.CREATOR, Role.CANDIDATE)
  updateStep4(@Request() req, @Body() body) {
    return this.profileService.updateStep4(req.user.userId, body);
  }

  // PATCH /profile/step5 — CREATOR or CANDIDATE only
  @Patch('step5')
  @Roles(Role.CREATOR, Role.CANDIDATE)
  updateStep5(@Request() req, @Body() body) {
    return this.profileService.updateStep5(req.user.userId, body);
  }
}
