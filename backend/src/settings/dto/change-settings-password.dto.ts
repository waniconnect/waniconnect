import { IsOptional, IsString, MinLength } from 'class-validator';

export class ChangeSettingsPasswordDto {
  /** Required when the account already has a password. */
  @IsOptional()
  @IsString()
  currentPassword?: string;

  @IsString()
  @MinLength(8)
  newPassword!: string;
}
