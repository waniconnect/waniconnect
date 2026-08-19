import { IsOptional, IsString, IsInt, Min, IsIn, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { CRM_REFERRAL_STATUSES } from './update-crm-status.dto';

export class ReferralListQueryDto {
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
	limit?: number;

	@IsOptional()
	@IsString()
	completionFilter?: string;

	@IsOptional()
	@IsString()
	gender?: string;

	@IsOptional()
	@IsString()
	maritalStatus?: string;

	@IsOptional()
	@IsString()
	community?: string;

	/** mine = own referrals; network = peer orgs only; all = mine + network */
	@IsOptional()
	@IsIn(['mine', 'network', 'all'])
	scope?: 'mine' | 'network' | 'all';

	/** Filter by originating community manager id */
	@IsOptional()
	@IsString()
	originManagerId?: string;

	@IsOptional()
	@IsIn([...CRM_REFERRAL_STATUSES])
	crmStatus?: string;
}
