import { IsIn, IsOptional, IsString } from 'class-validator';

export class RegisterNativePushDto {
  @IsString()
  token!: string;

  @IsOptional()
  @IsString()
  @IsIn(['android', 'ios'])
  platform?: string;

  @IsOptional()
  @IsString()
  userAgent?: string;
}
