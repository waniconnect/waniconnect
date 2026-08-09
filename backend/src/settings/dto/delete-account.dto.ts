import {
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class DeleteAccountDto {
  /** Required when the account has a password (re-auth before irreversible erase). */
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  currentPassword?: string;

  /** Required when the account has no password (WhatsApp-only). Must be exactly DELETE. */
  @IsOptional()
  @IsString()
  @MaxLength(20)
  confirmText?: string;

  @IsOptional()
  @IsString()
  @IsIn([
    'found_match',
    'got_married',
    'taking_break',
    'unhappy_matches',
    'misuse_profiles',
    'too_many_calls',
    'cant_edit_profile',
    'unsatisfactory',
    'other',
  ])
  reasonCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reasonDetail?: string;

  @IsOptional()
  @IsBoolean()
  marriedViaApp?: boolean | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  partnerName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  storyText?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  botherReasons?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  feedbackText?: string;
}
