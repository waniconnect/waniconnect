import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsOptional, IsString, Matches, MinLength, ValidateIf } from 'class-validator';
import { LegalConsentFieldsDto } from '../../common/dto/legal-consent.dto';
import {
	IsPersonNamePairWith,
	IsPersonNamePart,
} from '../../common/validators/is-person-name-part.decorator';

/** Treat blank strings as absent so @IsOptional skips @IsEmail. */
function emptyToUndefined(value: unknown): unknown {
	if (typeof value !== 'string') return value;
	const trimmed = value.trim();
	return trimmed ? trimmed : undefined;
}

export class SignupCreatorDto extends LegalConsentFieldsDto {
	// Creator account fields
	@ValidateIf((o) => !o.creatorName?.trim())
	@IsString()
	@IsPersonNamePart()
	@IsPersonNamePairWith('creatorLastName')
	creatorFirstName?: string;

	@ValidateIf((o) => !o.creatorName?.trim())
	@IsString()
	@IsPersonNamePart()
	creatorLastName?: string;

	/** Legacy single creator full name. */
	@ValidateIf((o) => !o.creatorFirstName?.trim() || !o.creatorLastName?.trim())
	@IsString()
	@MinLength(2)
	creatorName?: string;

	@Matches(/^\+?\d{6,15}$/)
	creatorPhone!: string;

	@IsOptional()
	@IsString()
	creatorPhoneCountryCode?: string;

	@Transform(({ value }) => emptyToUndefined(value))
	@IsOptional()
	@IsEmail()
	creatorEmail?: string;

	@IsOptional()
	@IsString()
	creatorGender?: string;

	/** Signup-only "I am" — Mother / Father / Brother / Sister (no edit later). */
	@IsIn(['Mother', 'Father', 'Brother', 'Sister'])
	creatorRelation!: string;

	/** Optional — creators can set a password later from Settings. */
	@Transform(({ value }) => emptyToUndefined(value))
	@IsOptional()
	@Matches(/^(?=(?:.*[A-Za-z]){6,})(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/, {
		message:
			'Password must be at least 8 characters and include 6 letters, 1 number, and 1 special character.',
	})
	password?: string;

	// Candidate profile fields in Step 1
	@IsIn(['Son', 'Daughter', 'Brother', 'Sister', 'Other'])
	profileFor!: string;

	@IsOptional()
	@IsString()
	profileForOther?: string;

	@ValidateIf((o) => !o.name?.trim())
	@IsString()
	@IsPersonNamePart()
	@IsPersonNamePairWith('lastName')
	firstName?: string;

	@ValidateIf((o) => !o.name?.trim())
	@IsString()
	@IsPersonNamePart()
	lastName?: string;

	/** Legacy candidate full name. */
	@ValidateIf((o) => !o.firstName?.trim() || !o.lastName?.trim())
	@IsString()
	@MinLength(2)
	name?: string;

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
	gender?: string;

	@IsOptional()
	@IsString()
	dob?: string;

	/** One-time proof from POST /auth/otp/verify for the creator WhatsApp. */
	@IsString()
	@MinLength(20)
	phoneProof!: string;

	/** Optional community referral slug from /join/:slug redirects. */
	@IsOptional()
	@IsString()
	@MinLength(2)
	referralSlug?: string;
}
