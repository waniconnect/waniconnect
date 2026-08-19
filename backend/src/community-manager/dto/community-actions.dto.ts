import { Type } from 'class-transformer';
import {
	IsArray,
	IsBoolean,
	IsDateString,
	IsEmail,
	IsIn,
	IsInt,
	IsOptional,
	IsString,
	Max,
	Min,
	MinLength,
} from 'class-validator';
import { CRM_REFERRAL_STATUSES } from './update-crm-status.dto';

export class RespondDecisionDto {
	@IsBoolean()
	approve!: boolean;
}

export class AddTeamMemberDto {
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

export class CreateIntroDto {
	@IsString()
	profileAId!: string;

	@IsString()
	profileBId!: string;

	@IsOptional()
	@IsString()
	@MinLength(1)
	note?: string;
}

export class MatchReadyQueryDto {
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(100)
	limit?: number;
}

export class MatchCompareQueryDto {
	@IsString()
	profileAId!: string;

	@IsString()
	profileBId!: string;
}

export class AssignReferralDto {
	@IsString()
	referredUserId!: string;

	@IsString()
	assigneeUserId!: string;

	@IsOptional()
	@IsDateString()
	dueAt?: string;

	@IsOptional()
	@IsString()
	note?: string;
}

export class AuditLogsQueryDto {
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(100)
	limit?: number;
}

export class BulkCrmStatusDto {
	@IsArray()
	@IsString({ each: true })
	userIds!: string[];

	@IsIn([...CRM_REFERRAL_STATUSES])
	crmStatus!: string;
}

export class EscalateReferralDto {
	@IsOptional()
	@IsString()
	reasonCategory?: string;

	@IsOptional()
	@IsString()
	severity?: string;

	@IsOptional()
	@IsString()
	note?: string;
}
