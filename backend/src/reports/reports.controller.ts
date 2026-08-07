import { Body, Controller, Headers, Param, Post, Request, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { RolesGuard } from '../auth/roles.guard';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { CreateReportDto } from './dto/create-report.dto';
import { CreateBugReportDto } from './dto/create-bug-report.dto';
import { CreateProductFeedbackDto } from './dto/create-product-feedback.dto';
import { ReportsService } from './reports.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post('profile/:profileId')
  @Roles(Role.CREATOR, Role.CANDIDATE)
  reportProfile(
    @Param('profileId') profileId: string,
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: CreateReportDto,
  ) {
    return this.reportsService.reportProfile(req.user, profileId, dto);
  }

  @Post('bug')
  @Throttle({ default: { limit: 10, ttl: 60 * 60 * 1000 } })
  @Roles(Role.CREATOR, Role.CANDIDATE)
  submitBugReport(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: CreateBugReportDto,
    @Headers('user-agent') userAgent?: string,
  ) {
    return this.reportsService.submitBugReport(req.user, dto, userAgent);
  }

  @Post('feedback')
  @Throttle({ default: { limit: 10, ttl: 60 * 60 * 1000 } })
  @Roles(Role.CREATOR, Role.CANDIDATE)
  submitProductFeedback(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: CreateProductFeedbackDto,
    @Headers('user-agent') userAgent?: string,
  ) {
    return this.reportsService.createProductFeedback(req.user, dto, userAgent);
  }
}
