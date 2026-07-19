import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class RequestEmailChangeDto {
  @IsEmail()
  email!: string;
}

export class ConfirmEmailChangeDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(4)
  @MaxLength(8)
  @Matches(/^\d+$/)
  code!: string;
}

export class RequestPhoneChangeDto {
  @IsString()
  @MinLength(6)
  @MaxLength(20)
  @Matches(/^\d+$/)
  phone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(5)
  phoneCountryCode?: string;
}

export class ConfirmPhoneChangeDto {
  @IsString()
  @MinLength(6)
  @MaxLength(20)
  @Matches(/^\d+$/)
  phone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(5)
  phoneCountryCode?: string;

  @IsString()
  @MinLength(4)
  @MaxLength(8)
  @Matches(/^\d+$/)
  code!: string;
}

/** Confirm OTP for verifying the account's current email or phone (no contact change). */
export class ConfirmContactVerifyDto {
  @IsString()
  @MinLength(4)
  @MaxLength(8)
  @Matches(/^\d+$/)
  code!: string;
}
