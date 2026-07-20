import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { FilterPresetsController } from './filter-presets.controller';
import { FilterPresetsService } from './filter-presets.service';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';
import { VerificationModule } from '../verification/verification.module';

@Module({
	imports: [PrismaModule, VerificationModule],
	controllers: [SearchController, FilterPresetsController],
	providers: [SearchService, FilterPresetsService],
	exports: [SearchService, FilterPresetsService],
})
export class SearchModule {}
