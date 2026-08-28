import { IsEmail, IsIn, IsOptional, IsString, Matches, MinLength } from 'class-validator';

export class SendPublicOtpDto {
	@IsOptional()
	@IsEmail()
	email?: string;

	@IsOptional()
	@Matches(/^\+?\d{6,15}$/)
	phone?: string;

	@IsOptional()
	@IsString()
	phoneCountryCode?: string;

	@IsOptional()
	@IsString()
	@Matches(/^[A-Z]{2}$/)
	phoneCountryIso?: string;

	/** When set with both contacts, both channels are sent in one call. */
	@IsOptional()
	@IsIn(['EMAIL_VERIFY', 'PHONE_VERIFY', 'SIGNUP_VERIFY'])
	purpose?: 'EMAIL_VERIFY' | 'PHONE_VERIFY' | 'SIGNUP_VERIFY';
}

export class VerifyPublicOtpDto {
	@IsOptional()
	@IsEmail()
	email?: string;

	@IsOptional()
	@Matches(/^\+?\d{6,15}$/)
	phone?: string;

	@IsOptional()
	@IsString()
	phoneCountryCode?: string;

	@IsOptional()
	@IsString()
	@Matches(/^[A-Z]{2}$/)
	phoneCountryIso?: string;

	@IsString()
	@Matches(/^\d{6}$/)
	code!: string;

	@IsOptional()
	@IsIn(['EMAIL_VERIFY', 'PHONE_VERIFY'])
	purpose?: 'EMAIL_VERIFY' | 'PHONE_VERIFY';
}
