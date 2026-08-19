import { Type } from 'class-transformer';
import { IsBoolean } from 'class-validator';

export class SetUsernameSearchableDto {
	@Type(() => Boolean)
	@IsBoolean()
	usernameSearchable!: boolean;
}
