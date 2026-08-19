import { Body, Controller, Get, Patch, Post, Request, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { RolesGuard } from '../auth/roles.guard';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { VerificationAccessGuard } from '../verification/verification-access.guard';
import { MatchingEssentialsGuard } from '../verification/matching-essentials.guard';
import { LookupUsernameDto } from './dto/lookup-username.dto';
import { SetUsernameDto } from './dto/set-username.dto';
import { SetUsernameSearchableDto } from './dto/set-username-searchable.dto';
import { UsernameService } from './username.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('username')
export class UsernameController {
	constructor(private readonly usernameService: UsernameService) {}

	@Get('me')
	@Roles(Role.CREATOR, Role.CANDIDATE)
	getMine(@Request() req: { user: AuthenticatedUser }) {
		return this.usernameService.getMine(req.user);
	}

	@Patch('me')
	@Roles(Role.CREATOR, Role.CANDIDATE)
	setMine(
		@Request() req: { user: AuthenticatedUser },
		@Body() dto: SetUsernameDto,
	) {
		return this.usernameService.setMine(req.user, dto.username);
	}

	@Patch('me/searchable')
	@Roles(Role.CREATOR, Role.CANDIDATE)
	setSearchable(
		@Request() req: { user: AuthenticatedUser },
		@Body() dto: SetUsernameSearchableDto,
	) {
		return this.usernameService.setSearchable(req.user, dto.usernameSearchable);
	}

	@Post('lookup')
	@UseGuards(VerificationAccessGuard, MatchingEssentialsGuard)
	@Roles(Role.CREATOR, Role.CANDIDATE)
	@Throttle({ default: { limit: 20, ttl: 15 * 60 * 1000 } })
	lookup(
		@Request() req: { user: AuthenticatedUser },
		@Body() dto: LookupUsernameDto,
	) {
		return this.usernameService.lookup(req.user, dto.username);
	}
}
