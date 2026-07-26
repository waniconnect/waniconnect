import { IsIn, IsOptional, IsString } from 'class-validator';

export class InviteOtpSendDto {
  @IsString()
  token!: string;

  /** EMAIL (default) or WHATSAPP */
  @IsOptional()
  @IsIn(['EMAIL', 'WHATSAPP'])
  channel?: 'EMAIL' | 'WHATSAPP';
}
