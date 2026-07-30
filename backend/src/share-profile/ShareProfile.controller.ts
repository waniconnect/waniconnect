import { Controller, Get, Param, Post, Request, UseGuards } from '@nestjs/common';
import { ShareProfileService } from './ShareProfile.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { VerificationAccessGuard } from '../verification/verification-access.guard';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { Throttle } from '@nestjs/throttler';
import { AllowDesktop } from '../security/allow-desktop.decorator';

@Controller('share-profile')
export class ShareProfileController {
	constructor(private readonly shareProfileService: ShareProfileService) {}

	@UseGuards(JwtAuthGuard, VerificationAccessGuard)
	@Post('link/:profileId')
	createShareLink(
		@Param('profileId') profileId: string,
		@Request() req: { user: AuthenticatedUser },
	) {
		return this.shareProfileService.createShareLink(profileId, req.user);
	}

	@AllowDesktop()
	@Get('public/:slug/:code')
	@Throttle({ default: { limit: 60, ttl: 60 * 1000 } })
	getSharedProfile(@Param('slug') slug: string, @Param('code') code: string) {
		return this.shareProfileService.getPublicProfileByShortCode(slug, code);
	}
}
