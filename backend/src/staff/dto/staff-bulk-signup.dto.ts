import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { StaffBulkSignupItemDto } from './staff-bulk-signup-item.dto';

export class StaffBulkSignupDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => StaffBulkSignupItemDto)
  items!: StaffBulkSignupItemDto[];
}
