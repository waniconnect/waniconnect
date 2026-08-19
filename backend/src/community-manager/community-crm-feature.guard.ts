import {
	CanActivate,
	ExecutionContext,
	Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { assertCommunityCrmFeature } from './community-crm-flags';
import { COMMUNITY_CRM_FEATURE_KEY } from './community-crm-feature.decorator';

@Injectable()
export class CommunityCrmFeatureGuard implements CanActivate {
	constructor(private readonly reflector: Reflector) {}

	canActivate(context: ExecutionContext): boolean {
		const feature = this.reflector.getAllAndOverride<string>(
			COMMUNITY_CRM_FEATURE_KEY,
			[context.getHandler(), context.getClass()],
		);
		if (!feature) return true;
		assertCommunityCrmFeature(feature as Parameters<typeof assertCommunityCrmFeature>[0]);
		return true;
	}
}
