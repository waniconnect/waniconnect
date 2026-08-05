import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Request,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { RolesGuard } from '../auth/roles.guard';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { BiodataImportService } from './biodata-import.service';
import {
  ApplyBiodataImportDto,
  CompleteBiodataImportDto,
  PresignBiodataImportDto,
} from './dto/biodata-import.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.CREATOR, Role.CANDIDATE)
@Controller('biodata-imports')
export class BiodataImportController {
  constructor(private readonly imports: BiodataImportService) {}

  @Get('availability')
  availability(
    @Request() req: { user: AuthenticatedUser },
    @Query('profileId') profileId?: string,
  ) {
    return this.imports.getAvailability(req.user, profileId);
  }

  @Get('profile/:profileId/latest')
  latest(
    @Request() req: { user: AuthenticatedUser },
    @Param('profileId') profileId: string,
  ) {
    return this.imports.getLatest(req.user, profileId);
  }

  @Post('presign')
  @Throttle({ default: { limit: 5, ttl: 60 * 60 * 1000 } })
  presign(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: PresignBiodataImportDto,
  ) {
    return this.imports.presign(req.user, dto);
  }

  @Post(':id/upload')
  @Throttle({ default: { limit: 10, ttl: 60 * 60 * 1000 } })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  upload(
    @Request() req: { user: AuthenticatedUser },
    @Param('id') id: string,
    @UploadedFile()
    file: { buffer: Buffer; mimetype?: string; size?: number; originalname?: string },
  ) {
    return this.imports.uploadViaServer(req.user, id, file);
  }

  @Post(':id/complete')
  @Throttle({ default: { limit: 10, ttl: 60 * 60 * 1000 } })
  complete(
    @Request() req: { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() dto: CompleteBiodataImportDto,
  ) {
    return this.imports.complete(req.user, id, dto);
  }

  @Get(':id')
  getStatus(
    @Request() req: { user: AuthenticatedUser },
    @Param('id') id: string,
  ) {
    return this.imports.getStatus(req.user, id);
  }

  /** Stage-1 only: Gemini human-section JSON (lines/personal/family/contact). No proposals. */
  @Get(':id/gemini-document')
  getGeminiDocument(
    @Request() req: { user: AuthenticatedUser },
    @Param('id') id: string,
  ) {
    return this.imports.getGeminiDocument(req.user, id);
  }

  @Post(':id/apply')
  @Throttle({ default: { limit: 10, ttl: 60 * 60 * 1000 } })
  apply(
    @Request() req: { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() dto: ApplyBiodataImportDto,
  ) {
    return this.imports.apply(req.user, id, dto);
  }

  @Delete(':id')
  cancel(
    @Request() req: { user: AuthenticatedUser },
    @Param('id') id: string,
  ) {
    return this.imports.cancel(req.user, id);
  }
}
