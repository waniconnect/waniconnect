import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateCommunityProfileDto {
	@IsOptional()
	@IsString()
	@MaxLength(500)
	description?: string;

	@IsOptional()
	@IsString()
	@MaxLength(2000)
	whatsappGroups?: string;

	@IsOptional()
	@IsString()
	@MaxLength(2048)
	logoUrl?: string;
}
