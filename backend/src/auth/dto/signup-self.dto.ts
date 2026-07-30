import { IsEmail, IsOptional, IsString, Matches, MinLength, ValidateIf } from 'class-validator';

export class SignupSelfDto {
	@IsOptional()
	@IsString()
	nameTitle?: string;

	@IsOptional()
	@IsString()
	nameTitleOther?: string;

	/** Preferred: given name at Candidate self-signup. */
	@ValidateIf((o) => !o.name?.trim())
	@IsString()
	@MinLength(1)
	firstName?: string;

	/** Preferred: family name at Candidate self-signup. */
	@ValidateIf((o) => !o.name?.trim())
	@IsString()
	@MinLength(1)
	lastName?: string;

	/** Legacy single full-name field (still accepted for older clients / staff bulk). */
	@ValidateIf((o) => !o.firstName?.trim() || !o.lastName?.trim())
	@IsString()
	@MinLength(2)
	name?: string;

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

	@Matches(/^(?=(?:.*[A-Za-z]){6,})(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/, {
		message:
			'Password must be at least 8 characters and include 6 letters, 1 number, and 1 special character.',
	})
	password!: string;

	/** One-time proof from POST /auth/otp/verify (email). */
	@IsString()
	@MinLength(20)
	emailProof!: string;

	/** One-time proof from POST /auth/otp/verify (WhatsApp). */
	@IsString()
	@MinLength(20)
	phoneProof!: string;
}
