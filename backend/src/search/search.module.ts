import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { FilterPresetsController } from './filter-presets.controller';
import { FilterPresetsService } from './filter-presets.service';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';

@Module({
	imports: [PrismaModule],
	controllers: [SearchController, FilterPresetsController],
	providers: [SearchService, FilterPresetsService],
	exports: [SearchService, FilterPresetsService],
})
export class SearchModule {}
