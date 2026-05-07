import { IsString, Length } from 'class-validator';

export class InviteOtpVerifyDto {
  @IsString()
  token!: string;

  @IsString()
  @Length(6, 6)
  code!: string;
}
