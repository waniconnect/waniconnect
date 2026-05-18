import { Injectable } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';
import { StaffBulkSignupItemDto } from './dto/staff-bulk-signup-item.dto';

@Injectable()
export class StaffService {
  constructor(private readonly authService: AuthService) {}

  bulkSignupStepOne(items: StaffBulkSignupItemDto[]) {
    return this.authService.bulkSignupCreatorProfiles(items);
  }
}
