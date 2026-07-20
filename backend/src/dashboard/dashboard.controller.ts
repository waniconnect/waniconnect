import { Controller, Get, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { DashboardService } from './dashboard.service';
import { VerificationAccessGuard } from '../verification/verification-access.guard';
import { Throttle } from '@nestjs/throttler';

@UseGuards(JwtAuthGuard, VerificationAccessGuard)
@Throttle({ default: { limit: 60, ttl: 60 * 1000 } })
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('home')
  getHome(@Request() req: { user: AuthenticatedUser }) {
    return this.dashboardService.getHomeData(req.user);
  }
}
