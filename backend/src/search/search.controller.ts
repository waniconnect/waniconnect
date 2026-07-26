import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SearchService } from './search.service';
import { SearchQueryDto } from './dto/search-query.dto';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { VerificationAccessGuard } from '../verification/verification-access.guard';
import { MatchingEssentialsGuard } from '../verification/matching-essentials.guard';
import { Throttle } from '@nestjs/throttler';

// Search is available to all authenticated roles
@UseGuards(JwtAuthGuard, VerificationAccessGuard, MatchingEssentialsGuard)
@Throttle({ default: { limit: 30, ttl: 60 * 1000 } })
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  // GET /search — filtered profile search (age, height, gotra, location, etc.)
  @Get()
  search(@Request() req: { user: AuthenticatedUser }, @Query() query: SearchQueryDto) {
    return this.searchService.search(req.user, query);
  }

  // GET /search/matches — auto-matched profiles based on candidate preferences
  @Get('matches')
  getMatches(@Request() req: { user: AuthenticatedUser }, @Query() query: SearchQueryDto) {
    return this.searchService.getMatches(req.user, query);
  }
}
