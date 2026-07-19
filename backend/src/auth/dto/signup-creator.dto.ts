import { IsEmail, IsIn, IsOptional, IsString, Matches, MinLength } from 'class-validator';

export class SignupCreatorDto {
	// Creator account fields
	@IsOptional()
	@IsString()
	creatorTitle?: string;

	@IsOptional()
	@IsString()
	creatorTitleOther?: string;

	@IsString()
	@MinLength(2)
	creatorName!: string;

	@Matches(/^\+?\d{6,15}$/)
	creatorPhone!: string;

	@IsOptional()
	@IsString()
	creatorPhoneCountryCode?: string;

	@IsEmail()
	creatorEmail!: string;

	@IsOptional()
	@IsString()
	creatorGender?: string;

	@IsOptional()
	@IsString()
	creatorRelation?: string;

	@MinLength(8)
	password!: string;

	// Candidate profile fields in Step 1
	@IsIn(['Son', 'Daughter', 'Brother', 'Sister', 'Other'])
	profileFor!: string;

	@IsOptional()
	@IsString()
	profileForOther?: string;

	@IsOptional()
	@IsString()
	nameTitle?: string;

	@IsOptional()
	@IsString()
	nameTitleOther?: string;

	@IsString()
	@MinLength(2)
	name!: string;

	@Matches(/^\+?\d{6,15}$/)
	phone!: string;

	@IsOptional()
	@IsString()
	phoneCountryCode?: string;

	@IsEmail()
	email!: string;

	@IsOptional()
	@IsString()
	gender?: string;

	@IsOptional()
	@IsString()
	dob?: string;
}
