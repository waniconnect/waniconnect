import { BadRequestException, Body, Controller, Delete, Post, Request, UseGuards } from '@nestjs/common';
import { IsIn, IsNumber, IsString, Max, Min } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { RolesGuard } from '../auth/roles.guard';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { UploadService } from './upload.service';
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

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('upload')
export class UploadController {
	constructor(private readonly uploadService: UploadService) {}

	/**
	 * POST /upload/profile-photo/presign
	 * Returns a short-lived S3 presigned PUT URL so the browser can upload directly.
	 */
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

	/**
	 * POST /upload/bug-report/presign
	 * Screenshots for in-app bug reports.
	 */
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

	/**
	 * DELETE /upload/profile-photo
	 * Deletes the S3 object. Only allows deleting keys under the caller's own prefix.
	 */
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

	/**
	 * DELETE /upload/bug-report
	 * Removes an unused bug-report screenshot before submit.
	 */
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
