import { IsString, MinLength } from 'class-validator';

export class ChangeSettingsPasswordDto {
  @IsString()
  currentPassword!: string;

  @IsString()
  @MinLength(8)
  newPassword!: string;
}
