import { IsString, IsEmail, IsOptional, MinLength, ValidateIf } from 'class-validator';

export class ReferralSignupDto {
	@ValidateIf((o) => !o.name?.trim())
	@IsString()
	@MinLength(1)
	firstName?: string;

	@ValidateIf((o) => !o.name?.trim())
	@IsString()
	@MinLength(1)
	lastName?: string;

	/** Legacy single candidate full name. */
	@ValidateIf((o) => !o.firstName?.trim() || !o.lastName?.trim())
	@IsString()
	@MinLength(2)
	name?: string;

	@IsString()
	gender!: string;

	@IsString()
	@MinLength(8)
	password!: string;

	@IsOptional()
	@IsEmail()
	email?: string;

	@IsOptional()
	@IsString()
	phone?: string;

	@IsOptional()
	@IsString()
	phoneCountryCode?: string;

	/** WhatsApp signup proof from POST /auth/otp/verify (required for Self flow). */
	@IsOptional()
	@IsString()
	phoneProof?: string;

	@IsOptional()
	@IsString()
	dob?: string;

	@IsOptional()
	@IsString()
	profileFor?: string;

	@IsOptional()
	@IsString()
	profileForOther?: string;

	@IsOptional()
	@IsString()
	maritalStatus?: string;

	// Creator fields (for non-Self flows)
	@ValidateIf((o) => o.profileFor && o.profileFor !== 'Self' && !o.creatorName?.trim())
	@IsString()
	@MinLength(1)
	creatorFirstName?: string;

	@ValidateIf((o) => o.profileFor && o.profileFor !== 'Self' && !o.creatorName?.trim())
	@IsString()
	@MinLength(1)
	creatorLastName?: string;

	@IsOptional()
	@IsString()
	creatorName?: string;

	@IsOptional()
	@IsString()
	creatorPhone?: string;

	@IsOptional()
	@IsString()
	creatorPhoneCountryCode?: string;

	/** WhatsApp signup proof for the creator account (required for non-Self flows). */
	@IsOptional()
	@IsString()
	creatorPhoneProof?: string;

	@IsOptional()
	@IsEmail()
	creatorEmail?: string;

	@IsOptional()
	@IsString()
	creatorGender?: string;

	@IsOptional()
	@IsString()
	creatorRelation?: string;

	// Optional biodata
	@IsOptional()
	@IsString()
	community?: string;

	@IsOptional()
	@IsString()
	gotra?: string;

	@IsOptional()
	@IsString()
	currentCity?: string;

	@IsOptional()
	@IsString()
	currentCityOther?: string;

	@IsOptional()
	@IsString()
	currentState?: string;

	@IsOptional()
	@IsString()
	currentStateOther?: string;

	@IsOptional()
	@IsString()
	currentCountry?: string;

	@IsOptional()
	@IsString()
	currentCountryOther?: string;

	@IsOptional()
	@IsString()
	height?: string;

	@IsOptional()
	@IsString()
	educationLevel?: string;

	@IsOptional()
	@IsString()
	occupation?: string;

	@IsOptional()
	@IsString()
	employmentStatus?: string;

	@IsOptional()
	@IsString()
	diet?: string;

	@IsOptional()
	@IsString()
	annualIncome?: string;

	@IsOptional()
	@IsString()
	motherTongue?: string;

	@IsOptional()
	@IsString()
	manglik?: string;

	@IsOptional()
	@IsString()
	bloodGroup?: string;

	@IsOptional()
	@IsString()
	about?: string;
}
