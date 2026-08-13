import { IsEmail, IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { LegalConsentFieldsDto } from '../../common/dto/legal-consent.dto';

export class AcceptInviteDto extends LegalConsentFieldsDto {
  @IsString()
  token!: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{6}$/)
  otpCode?: string;

  @MinLength(8)
  password!: string;

  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsOptional()
  @IsString()
  dateOfBirth?: string;

  @IsOptional()
  @Matches(/^\+?\d{10,15}$/)
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;
}
