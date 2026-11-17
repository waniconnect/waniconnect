import { Transform } from 'class-transformer';
import { IsEmail, IsOptional, IsString, Matches, MinLength, ValidateIf } from 'class-validator';
import { LegalConsentFieldsDto } from '../../common/dto/legal-consent.dto';
import {
	IsPersonNamePairWith,
	IsPersonNamePart,
} from '../../common/validators/is-person-name-part.decorator';

/** Treat blank strings as absent so @IsOptional skips @IsEmail / password rules. */
function emptyToUndefined(value: unknown): unknown {
	if (typeof value !== 'string') return value;
	const trimmed = value.trim();
	return trimmed ? trimmed : undefined;
}

export class SignupSelfDto extends LegalConsentFieldsDto {
	/** Preferred: given name at Candidate self-signup. */
	@ValidateIf((o) => !o.name?.trim())
	@IsString()
	@IsPersonNamePart()
	@IsPersonNamePairWith('lastName')
	firstName?: string;

	/** Preferred: family name at Candidate self-signup. */
	@ValidateIf((o) => !o.name?.trim())
	@IsString()
	@IsPersonNamePart()
	lastName?: string;

	/** Legacy single full-name field (still accepted for older clients / staff bulk). */
	@ValidateIf((o) => !o.firstName?.trim() || !o.lastName?.trim())
	@IsString()
	@MinLength(2)
	name?: string;

	/** Optional — candidates can add an email later from Settings. */
	@Transform(({ value }) => emptyToUndefined(value))
	@IsOptional()
	@IsEmail()
	email?: string;

	@Matches(/^\+?\d{6,15}$/)
	phone!: string;

	@IsOptional()
	@IsString()
	phoneCountryCode?: string;

	@IsOptional()
	@IsString()
	gender?: string;

	@IsOptional()
	@IsString()
	dob?: string;

	/** Optional — candidates can set a password later from Settings. */
	@Transform(({ value }) => emptyToUndefined(value))
	@IsOptional()
	@Matches(/^(?=(?:.*[A-Za-z]){6,})(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/, {
		message:
			'Password must be at least 8 characters and include 6 letters, 1 number, and 1 special character.',
	})
	password?: string;

	/** One-time proof from POST /auth/otp/verify (WhatsApp). */
	@IsString()
	@MinLength(20)
	phoneProof!: string;

	/** Optional community referral slug from /join/:slug redirects. */
	@IsOptional()
	@IsString()
	@MinLength(2)
	referralSlug?: string;
}
