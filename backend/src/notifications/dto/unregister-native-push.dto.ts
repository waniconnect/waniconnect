import { IsString } from 'class-validator';

export class UnregisterNativePushDto {
  @IsString()
  token!: string;
}
