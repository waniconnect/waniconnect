import { SetMetadata } from '@nestjs/common';
import type { CommunityCrmFeatureKey } from './community-crm-flags';

export const COMMUNITY_CRM_FEATURE_KEY = 'community_crm_feature';

export const CommunityCrmFeature = (feature: CommunityCrmFeatureKey) =>
	SetMetadata(COMMUNITY_CRM_FEATURE_KEY, feature);
