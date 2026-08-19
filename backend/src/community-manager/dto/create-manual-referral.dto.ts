import {
	IsBoolean,
	IsEmail,
	IsIn,
	IsOptional,
	IsString,
	Matches,
	MinLength,
	ValidateIf,
} from 'class-validator';

export class CreateManualReferralDto {
	@IsIn(['Self', 'Son', 'Daughter', 'Brother', 'Sister', 'Other'])
	profileFor!: string;

	@IsOptional()
	@IsString()
	profileForOther?: string;

	@ValidateIf((o) => !o.name?.trim())
	@IsString()
	@MinLength(1)
	firstName?: string;

	@ValidateIf((o) => !o.name?.trim())
	@IsString()
	@MinLength(1)
	lastName?: string;

	@ValidateIf((o) => !o.firstName?.trim() || !o.lastName?.trim())
	@IsString()
	@MinLength(2)
	name?: string;

	@IsIn(['Male', 'Female'])
	gender!: string;

	@IsOptional()
	@IsEmail()
	email?: string;

	@ValidateIf((o) => o.profileFor === 'Self')
	@Matches(/^\+?\d{10,15}$/)
	phone?: string;

	@IsOptional()
	@IsString()
	phoneCountryCode?: string;

	@IsOptional()
	@IsString()
	dob?: string;

	@MinLength(8)
	password!: string;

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

	@ValidateIf((o) => o.profileFor && o.profileFor !== 'Self')
	@Matches(/^\+?\d{10,15}$/)
	creatorPhone?: string;

	@IsOptional()
	@IsString()
	creatorPhoneCountryCode?: string;

	@ValidateIf((o) => o.profileFor && o.profileFor !== 'Self')
	@IsEmail()
	creatorEmail?: string;

	@IsOptional()
	@IsIn(['Male', 'Female'])
	creatorGender?: string;

	@ValidateIf((o) => o.profileFor && o.profileFor !== 'Self')
	@IsString()
	@MinLength(1)
	creatorRelation?: string;

	@IsOptional()
	@IsString()
	community?: string;

	@IsOptional()
	@IsBoolean()
	sendWhatsAppInvite?: boolean;
}
