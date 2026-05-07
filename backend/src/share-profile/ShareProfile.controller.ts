import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ShareProfileService } from './ShareProfile.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('share-profile')
export class ShareProfileController {
	constructor(private readonly shareProfileService: ShareProfileService) {}

	@UseGuards(JwtAuthGuard)
	@Post('link/:profileId')
	createShareLink(@Param('profileId') profileId: string) {
		return this.shareProfileService.createShareLink(profileId);
	}

	@Get('public/:slug/:code')
	getSharedProfile(@Param('slug') slug: string, @Param('code') code: string) {
		return this.shareProfileService.getPublicProfileByShortCode(slug, code);
	}
}
