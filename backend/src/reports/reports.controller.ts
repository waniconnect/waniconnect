import { Body, Controller, Param, Post, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { RolesGuard } from '../auth/roles.guard';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { CreateReportDto } from './dto/create-report.dto';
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
}
