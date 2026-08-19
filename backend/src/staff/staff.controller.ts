import { Body, Controller, Get, Post, Query, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { StaffService } from './staff.service';
import { StaffBulkSignupDto } from './dto/staff-bulk-signup.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.STAFF)
@Controller('staff')
export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  @Get('me')
  getAccount(@Request() req: { user: { userId: string }; ip?: string; headers: Record<string, unknown> }) {
    return this.staffService.getAccount(req.user.userId);
  }

  @Get('users')
  searchUsers(
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.staffService.searchUsers({
      search,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get('bulk-history')
  listBulkHistory(
    @Request() req: { user: { userId: string } },
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.staffService.listBulkHistory(req.user.userId, {
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Post('bulk-signup')
  bulkSignup(
    @Body() body: StaffBulkSignupDto,
    @Request() req: { user: { userId: string }; ip?: string; headers: Record<string, unknown> },
  ) {
    const userAgent = typeof req.headers?.['user-agent'] === 'string'
      ? req.headers['user-agent']
      : null;
    return this.staffService.bulkSignupStepOne(body.items, req.user.userId, {
      ipAddress: req.ip || null,
      userAgent,
    });
  }
}
