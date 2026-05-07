import { IsString } from 'class-validator';

export class InviteOtpSendDto {
  @IsString()
  token!: string;
}
