import { IsOptional, IsString } from 'class-validator';

export class WithdrawConsentDto {
  /** Optional note for audit (e.g. reason). */
  @IsOptional()
  @IsString()
  reason?: string;
}
