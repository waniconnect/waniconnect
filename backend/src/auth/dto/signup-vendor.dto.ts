import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { LegalConsentFieldsDto } from '../../common/dto/legal-consent.dto';
import { VENDOR_CATEGORIES } from '../../wedding/wedding-templates';

const CATEGORY_KEYS = VENDOR_CATEGORIES.map((c) => c.key);

function emptyToUndefined(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

export class SignupVendorDto extends LegalConsentFieldsDto {
  @IsString()
  @MinLength(2)
  brandName!: string;

  @IsString()
  @MinLength(2)
  city!: string;

  @IsIn(CATEGORY_KEYS)
  category!: string;

  @Matches(/^\+?\d{6,15}$/)
  phone!: string;

  @IsOptional()
  @IsString()
  phoneCountryCode?: string;

  @Transform(({ value }) => emptyToUndefined(value))
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  contactName?: string;

  @IsString()
  @MinLength(20)
  phoneProof!: string;

  @IsOptional()
  @IsString()
  inviteToken?: string;
}
