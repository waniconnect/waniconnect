import { Body, Controller, Get, Post, Param, Request, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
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

  @Post('masked-aadhaar/presign')
  @Throttle({ default: { limit: 10, ttl: 60 * 60 * 1000 } })
  presign(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: PresignVerificationDocumentDto,
  ) {
    return this.verificationService.presignDocument(req.user, dto);
  }

  @Post('masked-aadhaar/:verificationDocumentId/upload')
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

  @Post('masked-aadhaar/complete')
  @Throttle({ default: { limit: 10, ttl: 60 * 60 * 1000 } })
  complete(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: CompleteVerificationDocumentDto,
  ) {
    return this.verificationService.completeDocument(req.user, dto);
  }
}
