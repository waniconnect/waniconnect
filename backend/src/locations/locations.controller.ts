import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Type } from 'class-transformer';
import { Throttle } from '@nestjs/throttler';
import { AllowDesktop } from '../security/allow-desktop.decorator';
import { LocationsService } from './locations.service';

class CitySearchQueryDto {
	@IsString()
	@MinLength(2)
	@MaxLength(80)
	q!: string;

	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(50)
	limit?: number;

	@IsOptional()
	@IsString()
	@MaxLength(2)
	countryIso?: string;

	/** Major cities / district HQs only — excludes villages (signup residence). */
	@IsOptional()
	@IsString()
	popularOnly?: string;
}

class ResolveLocationDto {
	@IsString()
	@MinLength(1)
	@MaxLength(200)
	text!: string;
}

@Controller('locations')
export class LocationsController {
	constructor(private readonly locationsService: LocationsService) {}

	@Get('cities')
	@AllowDesktop()
	@Throttle({ default: { limit: 120, ttl: 60_000 } })
	async searchCities(@Query() query: CitySearchQueryDto) {
		const popularOnly = ['1', 'true', 'yes'].includes(
			String(query.popularOnly || '').trim().toLowerCase(),
		);
		const results = await this.locationsService.searchCities(query.q, {
			limit: query.limit ?? 20,
			countryIso: query.countryIso,
			popularOnly,
		});
		return { results };
	}

	@Get('countries')
	@AllowDesktop()
	@Throttle({ default: { limit: 30, ttl: 60_000 } })
	async listCountries() {
		const results = await this.locationsService.listCountries();
		return { results };
	}

	@Get('india-cities')
	@AllowDesktop()
	@Throttle({ default: { limit: 20, ttl: 60_000 } })
	async indiaCities(@Query('limit') limit?: string) {
		const n = Number(limit);
		const results = await this.locationsService.indiaCityNames(
			Number.isFinite(n) ? n : 8000,
		);
		return { results };
	}

	@Get('status')
	@AllowDesktop()
	async status() {
		return this.locationsService.catalogReady();
	}

	@Post('resolve')
	@AllowDesktop()
	@Throttle({ default: { limit: 60, ttl: 60_000 } })
	async resolve(@Body() body: ResolveLocationDto) {
		return this.locationsService.resolveText(body.text);
	}
}
