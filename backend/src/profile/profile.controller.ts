import { Controller, Get, Patch, Post, Param, Body, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { ProfileService } from './profile.service';
import { Step1Dto } from './dto/step1.dto';
import { Step2Dto } from './dto/step2.dto';
import { Step3Dto } from './dto/step3.dto';
import { Step4Dto } from './dto/step4.dto';
import { Step5Dto } from './dto/step5.dto';
import { IcebreakersDto } from './dto/icebreakers.dto';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { VerificationAccessGuard } from '../verification/verification-access.guard';
import { Throttle } from '@nestjs/throttler';

@UseGuards(JwtAuthGuard, RolesGuard)
@Throttle({ default: { limit: 120, ttl: 60 * 1000 } })
@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  // GET /profile/me — returns the profile for the currently authenticated user
  // MUST come before GET /:id so "me" is not treated as a profile ID
  @Get('me')
  @Roles(Role.CREATOR, Role.CANDIDATE)
  getMyProfile(@Request() req: { user: AuthenticatedUser }) {
    return this.profileService.findMyProfile(req.user.userId, req.user.role);
  }

  /** First-message icebreaker suggestions (must be before :id routes). */
  @Post('assist/icebreakers')
  @Throttle({ default: { limit: 20, ttl: 60 * 60 * 1000 } })
  @Roles(Role.CANDIDATE)
  generateIcebreakers(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: IcebreakersDto,
  ) {
    return this.profileService.generateIcebreakers(req.user, dto.targetProfileId);
  }

  // GET /profile/:id — any authenticated user
  @Get(':id')
  @UseGuards(VerificationAccessGuard)
  getProfile(@Param('id') id: string, @Request() req: { user: AuthenticatedUser }) {
    return this.profileService.findById(id, req.user);
  }

  // PATCH /profile/step1/:id
  @Patch('step1/:id')
  @Roles(Role.ADMIN, Role.STAFF, Role.CREATOR, Role.CANDIDATE)
  updateStep1(
    @Param('id') id: string,
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: Step1Dto,
  ) {
    return this.profileService.updateStep1(id, req.user, dto);
  }

  // PATCH /profile/step2/:id
  @Patch('step2/:id')
  @Roles(Role.ADMIN, Role.STAFF, Role.CREATOR, Role.CANDIDATE)
  updateStep2(
    @Param('id') id: string,
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: Step2Dto,
  ) {
    return this.profileService.updateStep2(id, req.user, dto);
  }

  /** Generate + save matrimonial About Me from profile facts. */
  @Post(':id/generate-about')
  @Throttle({ default: { limit: 8, ttl: 60 * 60 * 1000 } })
  @Roles(Role.ADMIN, Role.STAFF, Role.CREATOR, Role.CANDIDATE)
  generateAbout(
    @Param('id') id: string,
    @Request() req: { user: AuthenticatedUser },
  ) {
    return this.profileService.generateAboutMe(id, req.user);
  }

  /** Profile completeness coach tips. */
  @Post(':id/coach')
  @Throttle({ default: { limit: 20, ttl: 60 * 60 * 1000 } })
  @Roles(Role.ADMIN, Role.STAFF, Role.CREATOR, Role.CANDIDATE)
  generateCoach(
    @Param('id') id: string,
    @Request() req: { user: AuthenticatedUser },
  ) {
    return this.profileService.generateProfileCoach(id, req.user);
  }

  /** Photo tips for the photos step. */
  @Post(':id/photo-tips')
  @Throttle({ default: { limit: 20, ttl: 60 * 60 * 1000 } })
  @Roles(Role.ADMIN, Role.STAFF, Role.CREATOR, Role.CANDIDATE)
  generatePhotoTips(
    @Param('id') id: string,
    @Request() req: { user: AuthenticatedUser },
  ) {
    return this.profileService.generatePhotoTips(id, req.user);
  }

  // PATCH /profile/step3/:id
  @Patch('step3/:id')
  @Roles(Role.ADMIN, Role.STAFF, Role.CREATOR, Role.CANDIDATE)
  updateStep3(
    @Param('id') id: string,
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: Step3Dto,
  ) {
    return this.profileService.updateStep3(id, req.user, dto);
  }

  // PATCH /profile/step4/:id
  @Patch('step4/:id')
  @Roles(Role.ADMIN, Role.STAFF, Role.CREATOR, Role.CANDIDATE)
  updateStep4(
    @Param('id') id: string,
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: Step4Dto,
  ) {
    return this.profileService.updateStep4(id, req.user, dto);
  }

  // PATCH /profile/step5/:id
  @Patch('step5/:id')
  @Roles(Role.ADMIN, Role.STAFF, Role.CREATOR, Role.CANDIDATE)
  updateStep5(
    @Param('id') id: string,
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: Step5Dto,
  ) {
    return this.profileService.updateStep5(id, req.user, dto);
  }
}

