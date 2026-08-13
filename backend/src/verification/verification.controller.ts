import { Body, Controller, Get, Post, Param, Query, Request, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { RolesGuard } from '../auth/roles.guard';
import {
  CompleteVerificationDocumentDto,
  PresignVerificationDocumentDto,
} from './dto/verification-document.dto';
import { VerificationService } from './verification.service';
import { Throttle } from '@nestjs/throttler';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.CREATOR, Role.CANDIDATE)
@Controller('verification')
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) {}

  @Get('me')
  getMyStatus(@Request() req: { user: AuthenticatedUser }) {
    return this.verificationService.getMyStatus(req.user);
  }

  @Get('browse-access')
  getBrowseAccess(@Request() req: { user: AuthenticatedUser }) {
    return this.verificationService.getBrowseAccess(req.user);
  }

  @Get('matching-essentials')
  getMatchingEssentials(
    @Request() req: { user: AuthenticatedUser },
    @Query('surface') surface?: string,
  ) {
    const allowed = ['search', 'chat', 'matches', 'matching', 'kundali'] as const;
    const normalized = String(surface || 'matching').toLowerCase();
    const safe = (allowed as readonly string[]).includes(normalized)
      ? (normalized as typeof allowed[number])
      : 'matching';
    return this.verificationService.getMatchingEssentialsAccess(req.user, safe);
  }

  @Post('browse/view')
  @Throttle({ default: { limit: 120, ttl: 60 * 1000 } })
  recordBrowseView(
    @Request() req: { user: AuthenticatedUser },
    @Body() body: { profileId?: string },
  ) {
    const profileId = String(body?.profileId || '').trim();
    return this.verificationService.recordDiscoverBrowseView(req.user, profileId);
  }

  /** Selfie verification upload — candidate-only (parents/creators never upload). */
  @Post('selfie/presign')
  @Roles(Role.CANDIDATE)
  @Throttle({ default: { limit: 10, ttl: 60 * 60 * 1000 } })
  selfiePresign(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: PresignVerificationDocumentDto,
  ) {
    return this.verificationService.presignDocument(req.user, dto);
  }

  @Post('selfie/:verificationDocumentId/upload')
  @Roles(Role.CANDIDATE)
  @Throttle({ default: { limit: 10, ttl: 60 * 60 * 1000 } })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  selfieUpload(
    @Request() req: { user: AuthenticatedUser },
    @Param('verificationDocumentId') verificationDocumentId: string,
    @UploadedFile()
    file: { buffer: Buffer; mimetype?: string; size?: number; originalname?: string },
  ) {
    return this.verificationService.uploadViaServer(req.user, verificationDocumentId, file);
  }

  @Post('selfie/complete')
  @Roles(Role.CANDIDATE)
  @Throttle({ default: { limit: 10, ttl: 60 * 60 * 1000 } })
  selfieComplete(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: CompleteVerificationDocumentDto,
  ) {
    return this.verificationService.completeDocument(req.user, dto);
  }

  /** @deprecated Alias — prefer /verification/selfie/* (Phase 1 selfie migration). */
  @Post('masked-aadhaar/presign')
  @Roles(Role.CANDIDATE)
  @Throttle({ default: { limit: 10, ttl: 60 * 60 * 1000 } })
  presign(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: PresignVerificationDocumentDto,
  ) {
    return this.verificationService.presignDocument(req.user, dto);
  }

  /** @deprecated Alias — prefer /verification/selfie/* */
  @Post('masked-aadhaar/:verificationDocumentId/upload')
  @Roles(Role.CANDIDATE)
  @Throttle({ default: { limit: 10, ttl: 60 * 60 * 1000 } })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  upload(
    @Request() req: { user: AuthenticatedUser },
    @Param('verificationDocumentId') verificationDocumentId: string,
    @UploadedFile()
    file: { buffer: Buffer; mimetype?: string; size?: number; originalname?: string },
  ) {
    return this.verificationService.uploadViaServer(req.user, verificationDocumentId, file);
  }

  /** @deprecated Alias — prefer /verification/selfie/* */
  @Post('masked-aadhaar/complete')
  @Roles(Role.CANDIDATE)
  @Throttle({ default: { limit: 10, ttl: 60 * 60 * 1000 } })
  complete(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: CompleteVerificationDocumentDto,
  ) {
    return this.verificationService.completeDocument(req.user, dto);
  }
}
