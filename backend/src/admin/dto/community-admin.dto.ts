import { Type } from 'class-transformer';
import {
	IsBoolean,
	IsEmail,
	IsInt,
	IsOptional,
	IsString,
	Max,
	Min,
	MinLength,
	IsIn,
} from 'class-validator';

export class CreateCommunityManagerDto {
	@IsString()
	@MinLength(2)
	fullName!: string;

	@IsEmail()
	email!: string;

	@IsOptional()
	@IsString()
	phone?: string;

	@IsString()
	@MinLength(8)
	password!: string;

	@IsString()
	@MinLength(2)
	groupName!: string;

	@IsString()
	@MinLength(2)
	slug!: string;

	@IsOptional()
	@IsString()
	description?: string;
}

export class UpdateCommunityManagerDto {
	@IsOptional()
	@IsString()
	groupName?: string;

	@IsOptional()
	@IsString()
	slug?: string;

	@IsOptional()
	@IsString()
	description?: string;

	@IsOptional()
	@IsBoolean()
	isActive?: boolean;
}

export class AddCommunityTeamMemberDto {
	@IsString()
	@MinLength(2)
	fullName!: string;

	@IsEmail()
	email!: string;

	@IsOptional()
	@IsString()
	phone?: string;

	@IsString()
	@MinLength(8)
	password!: string;

	@IsOptional()
	@IsIn(['ADMIN', 'STAFF'])
	role?: 'ADMIN' | 'STAFF';
}

export class CreateCommunityNetworkDto {
	@IsString()
	@MinLength(2)
	name!: string;

	@IsOptional()
	@IsString()
	description?: string;
}

export class UpdateCommunityNetworkDto {
	@IsOptional()
	@IsString()
	name?: string;

	@IsOptional()
	@IsString()
	description?: string;

	@IsOptional()
	@IsBoolean()
	isActive?: boolean;
}

export class AddCommunityNetworkMemberDto {
	@IsString()
	communityManagerId!: string;
}

export class CommunityReferralsQueryDto {
	@IsOptional()
	@IsString()
	search?: string;

	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	page?: number;

	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(100)
	pageSize?: number;

	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(100)
	limit?: number;
}

export class CommunityOversightQueryDto {
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(7)
	@Max(365)
	days?: number;
}

export class ReassignCommunityReferralDto {
	@IsString()
	communityManagerId!: string;
}

export class AdminPatchCrmStatusDto {
	@IsIn(['NEW', 'CONTACTED', 'PROFILE_IN_PROGRESS', 'READY_TO_MATCH', 'ON_HOLD', 'CLOSED'])
	status!: string;
}
