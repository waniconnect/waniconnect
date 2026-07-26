import { IsIn, IsOptional, IsString, Length } from 'class-validator';

export class InviteOtpVerifyDto {
  @IsString()
  token!: string;

  @IsString()
  @Length(6, 6)
  code!: string;

  /** EMAIL (default) or WHATSAPP */
  @IsOptional()
  @IsIn(['EMAIL', 'WHATSAPP'])
  channel?: 'EMAIL' | 'WHATSAPP';
}
