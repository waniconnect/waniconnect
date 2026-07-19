import { IsString, MinLength, MaxLength } from 'class-validator';

export class CreateManagerNoteDto {
	@IsString()
	@MinLength(1)
	@MaxLength(2000)
	body!: string;
}
