import { IsString, MaxLength, MinLength } from 'class-validator';

export class SetUsernameDto {
	@IsString()
	@MinLength(1)
	@MaxLength(32)
	username!: string;
}
