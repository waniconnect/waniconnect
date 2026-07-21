import { IsString, IsEmail, IsOptional, MinLength } from 'class-validator';

export class ReferralSignupDto {
	@IsString()
	name!: string;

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
	@IsOptional()
	@IsString()
	creatorName?: string;

	@IsOptional()
	@IsString()
	creatorPhone?: string;

	@IsOptional()
	@IsString()
	creatorPhoneCountryCode?: string;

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
	complexion?: string;

	@IsOptional()
	@IsString()
	bloodGroup?: string;

	@IsOptional()
	@IsString()
	about?: string;
}
