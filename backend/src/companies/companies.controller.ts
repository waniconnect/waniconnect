import { Body, Controller, Get, Post, Query, Req } from '@nestjs/common';
import { IsOptional, IsString, IsInt, Max, Min, MinLength, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { AllowDesktop } from '../security/allow-desktop.decorator';
import { CompaniesService } from './companies.service';

class CompanySearchQueryDto {
	@IsString()
	@MinLength(3)
	@MaxLength(80)
	q!: string;

	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(8)
	limit?: number;
}

class CompanyMirrorDto {
	@IsString()
	@MinLength(3)
	@MaxLength(180)
	domain!: string;

	@IsOptional()
	@IsString()
	@MaxLength(200)
	name?: string;

	/** Optional Logo.dev URL from an older client — ignored for display; used only as fetch source. */
	@IsOptional()
	@IsString()
	@MaxLength(500)
	logoUrl?: string;
}

function clientIp(req: Request): string {
	const xf = req.headers['x-forwarded-for'];
	if (typeof xf === 'string' && xf.trim()) {
		return xf.split(',')[0].trim();
	}
	if (Array.isArray(xf) && xf[0]) return String(xf[0]).split(',')[0].trim();
	return req.ip || 'unknown';
}

/**
 * Company search + logo mirror.
 * Search is public (Self signup before JWT) but heavily rate-limited.
 * Mirror is also public so signup can host logos before account exists;
 * IP + monthly caps prevent abuse.
 */
@Controller('companies')
export class CompaniesController {
	constructor(private readonly companiesService: CompaniesService) {}

	@Get('search')
	@AllowDesktop()
	@Throttle({ default: { limit: 30, ttl: 60_000 } })
	async search(@Query() query: CompanySearchQueryDto, @Req() req: Request) {
		return this.companiesService.search(query.q, query.limit ?? 6, clientIp(req));
	}

	@Post('mirror')
	@AllowDesktop()
	@Throttle({ default: { limit: 20, ttl: 60_000 } })
	async mirror(@Body() body: CompanyMirrorDto, @Req() req: Request) {
		const result = await this.companiesService.mirrorLogo(
			body.domain,
			clientIp(req),
			body.logoUrl || '',
		);
		if (!result) {
			return {
				domain: this.companiesService.sanitizeDomain(body.domain),
				logoUrl: '',
				cached: false,
				limited: true,
			};
		}
		return { ...result, limited: false };
	}
}
