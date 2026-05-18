import { Body, Controller, Post, UseGuards } from '@nestjs/common';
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

  // Bulk create creator + candidate step-1 records, max 10 rows.
  @Post('bulk-signup')
  bulkSignup(@Body() body: StaffBulkSignupDto) {
    return this.staffService.bulkSignupStepOne(body.items);
  }
}
