import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class InviteCreatorDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  relation!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  relationOther?: string;

  /** Stored for the family manager login; invite is delivered by WhatsApp only. */
  @IsEmail()
  inviteEmail!: string;

  @IsString()
  @Matches(/^\+?\d{10,15}$/)
  invitePhone!: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{1,4}$/)
  phoneCountryCode?: string;
}
