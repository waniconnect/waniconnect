import { IsIn, IsString } from 'class-validator';

export const CRM_REFERRAL_STATUSES = [
	'NEW',
	'CONTACTED',
	'PROFILE_IN_PROGRESS',
	'READY_TO_MATCH',
	'ON_HOLD',
	'CLOSED',
] as const;

export type CrmReferralStatusValue = (typeof CRM_REFERRAL_STATUSES)[number];

export class UpdateCrmStatusDto {
	@IsString()
	@IsIn([...CRM_REFERRAL_STATUSES])
	crmStatus!: CrmReferralStatusValue;
}
