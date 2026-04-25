import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SearchService } from './search.service';

// Search is available to all authenticated roles
@UseGuards(JwtAuthGuard)
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  // GET /search — filtered profile search (age, height, gotra, location, etc.)
  @Get()
  search(@Query() query) {
    return this.searchService.search(query);
  }

  // GET /search/matches — auto-matched profiles based on candidate preferences
  @Get('matches')
  getMatches(@Query() query) {
    return this.searchService.getMatches(query);
  }
}
