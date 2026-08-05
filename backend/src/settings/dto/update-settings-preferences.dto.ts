import { PhotoVisibility } from '../../prisma/client';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';

export class UpdateSettingsPreferencesDto {
  @IsOptional()
  @IsBoolean()
  twoFactorEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  loginAlertsEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  profileVisible?: boolean;

  @IsOptional()
  @IsBoolean()
  showOnlineStatus?: boolean;

  @IsOptional()
  @IsBoolean()
  showLastSeen?: boolean;

  @IsOptional()
  @IsEnum(PhotoVisibility)
  photoVisibility?: PhotoVisibility;

  @IsOptional()
  @IsBoolean()
  readReceipts?: boolean;

  @IsOptional()
  @IsBoolean()
  showDistance?: boolean;

  @IsOptional()
  @IsBoolean()
  allowDirectFirstMessage?: boolean;

  @IsOptional()
  @IsBoolean()
  showWhoViewedProfile?: boolean;

  @IsOptional()
  @IsBoolean()
  notifMatches?: boolean;

  @IsOptional()
  @IsBoolean()
  notifMessages?: boolean;

  @IsOptional()
  @IsBoolean()
  notifProfileViews?: boolean;

  @IsOptional()
  @IsBoolean()
  notifInterests?: boolean;

  @IsOptional()
  @IsBoolean()
  notifVerification?: boolean;

  @IsOptional()
  @IsBoolean()
  notifEmailDigest?: boolean;

  @IsOptional()
  @IsBoolean()
  notifSounds?: boolean;
}
