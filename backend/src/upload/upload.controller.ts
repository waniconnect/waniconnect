import {
	BadRequestException,
	Body,
	Controller,
	Delete,
	ForbiddenException,
	Get,
	Header,
	NotFoundException,
	Param,
	Post,
	Query,
	Request,
	Res,
	UseGuards,
} from '@nestjs/common';
import { IsIn, IsNumber, IsString, Max, Min } from 'class-validator';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { RolesGuard } from '../auth/roles.guard';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { AllowDesktop } from '../security/allow-desktop.decorator';
import { UploadService, PhotoVariantSize } from './upload.service';
import { Throttle } from '@nestjs/throttler';

class PresignRequestDto {
	@IsIn(['image/jpeg', 'image/jpg', 'image/png'])
	contentType!: string;

	@IsNumber()
	@Min(1)
	@Max(10 * 1024 * 1024)
	fileSizeBytes!: number;
}

class DeletePhotoDto {
	@IsString()
	storageKey!: string;
}

class ConfirmPhotoDto {
	@IsString()
	storageKey!: string;
}

@Controller('upload')
export class UploadController {
	constructor(private readonly uploadService: UploadService) {}

	/**
	 * Public resized photo for cards/avatars (same-origin /api).
	 * Prefer stored card/thumb; generate + persist on first miss.
	 * Full-size requires authentication — see GET photo/:photoId/full.
	 */
	@AllowDesktop()
	@Get('photo/:photoId')
	@Header('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800')
	async getPhotoVariant(
		@Param('photoId') photoId: string,
		@Query('s') sizeRaw: string | undefined,
		@Res() res: Response,
	) {
		const size = (String(sizeRaw || 'card').toLowerCase() as PhotoVariantSize);
		if (size === 'full') {
			throw new ForbiddenException(
				'Full-size photos require authentication. Use GET /upload/photo/:photoId/full.',
			);
		}
		if (!['thumb', 'card'].includes(size)) {
			throw new BadRequestException('Invalid size');
		}
		const jpeg = await this.uploadService.getVariantJpeg(photoId, size);
		if (!jpeg) throw new NotFoundException('Photo not found');
		res.setHeader('Content-Type', 'image/jpeg');
		res.setHeader('Content-Length', String(jpeg.length));
		res.send(jpeg);
	}

	/** Authenticated full-resolution photo; respects profile photoVisibility. */
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Get('photo/:photoId/full')
	@Header('Cache-Control', 'private, max-age=3600')
	@Roles(Role.ADMIN, Role.STAFF, Role.CREATOR, Role.CANDIDATE, Role.COMMUNITY_MANAGER)
	async getFullPhoto(
		@Param('photoId') photoId: string,
		@Request() req: { user: AuthenticatedUser },
		@Res() res: Response,
	) {
		const jpeg = await this.uploadService.getFullJpegForViewer(photoId, req.user);
		if (!jpeg) throw new NotFoundException('Photo not found');
		res.setHeader('Content-Type', 'image/jpeg');
		res.setHeader('Content-Length', String(jpeg.length));
		res.send(jpeg);
	}

	@UseGuards(JwtAuthGuard, RolesGuard)
	@Post('profile-photo/presign')
	@Throttle({ default: { limit: 20, ttl: 60 * 60 * 1000 } })
	@Roles(Role.CREATOR, Role.CANDIDATE)
	getPresignedUploadUrl(
		@Request() req: { user: AuthenticatedUser },
		@Body() dto: PresignRequestDto,
	) {
		return this.uploadService.getPresignedUploadUrl(
			req.user.userId,
			dto.contentType,
			dto.fileSizeBytes,
			'profile-photos',
		);
	}

	@UseGuards(JwtAuthGuard, RolesGuard)
	@Post('bug-report/presign')
	@Throttle({ default: { limit: 30, ttl: 60 * 60 * 1000 } })
	@Roles(Role.CREATOR, Role.CANDIDATE)
	getBugReportPresignedUploadUrl(
		@Request() req: { user: AuthenticatedUser },
		@Body() dto: PresignRequestDto,
	) {
		return this.uploadService.getPresignedUploadUrl(
			req.user.userId,
			dto.contentType,
			dto.fileSizeBytes,
			'bug-reports',
		);
	}

	/** Verify S3 object is a real image before attaching to a profile. */
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Post('profile-photo/confirm')
	@Throttle({ default: { limit: 40, ttl: 60 * 60 * 1000 } })
	@Roles(Role.CREATOR, Role.CANDIDATE)
	confirmProfilePhoto(
		@Request() req: { user: AuthenticatedUser },
		@Body() dto: ConfirmPhotoDto,
	) {
		return this.uploadService.assertValidUploadedImage(
			req.user.userId,
			dto.storageKey,
			'profile-photos',
		);
	}

	@UseGuards(JwtAuthGuard, RolesGuard)
	@Post('bug-report/confirm')
	@Throttle({ default: { limit: 40, ttl: 60 * 60 * 1000 } })
	@Roles(Role.CREATOR, Role.CANDIDATE)
	confirmBugReportPhoto(
		@Request() req: { user: AuthenticatedUser },
		@Body() dto: ConfirmPhotoDto,
	) {
		return this.uploadService.assertValidUploadedImage(
			req.user.userId,
			dto.storageKey,
			'bug-reports',
		);
	}

	@UseGuards(JwtAuthGuard, RolesGuard)
	@Delete('profile-photo')
	@Throttle({ default: { limit: 30, ttl: 60 * 60 * 1000 } })
	@Roles(Role.CREATOR, Role.CANDIDATE)
	async deletePhoto(
		@Request() req: { user: AuthenticatedUser },
		@Body() dto: DeletePhotoDto,
	) {
		const expectedPrefix = `profile-photos/${req.user.userId}/`;
		if (!dto.storageKey.startsWith(expectedPrefix)) {
			throw new BadRequestException('You can only delete your own photos.');
		}
		await this.uploadService.deleteObject(dto.storageKey);
		return { success: true };
	}

	@UseGuards(JwtAuthGuard, RolesGuard)
	@Delete('bug-report')
	@Throttle({ default: { limit: 40, ttl: 60 * 60 * 1000 } })
	@Roles(Role.CREATOR, Role.CANDIDATE)
	async deleteBugReportPhoto(
		@Request() req: { user: AuthenticatedUser },
		@Body() dto: DeletePhotoDto,
	) {
		const expectedPrefix = `bug-reports/${req.user.userId}/`;
		if (!dto.storageKey.startsWith(expectedPrefix)) {
			throw new BadRequestException('You can only delete your own screenshots.');
		}
		await this.uploadService.deleteObject(dto.storageKey);
		return { success: true };
	}
}
