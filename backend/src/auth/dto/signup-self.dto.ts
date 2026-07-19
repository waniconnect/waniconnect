import { IsEmail, IsOptional, IsString, Matches, MinLength } from 'class-validator';

export class SignupSelfDto {
	@IsOptional()
	@IsString()
	nameTitle?: string;

	@IsOptional()
	@IsString()
	nameTitleOther?: string;

	@IsString()
	@MinLength(2)
	name!: string;

	@IsEmail()
	email!: string;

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

	@MinLength(8)
	password!: string;
}
