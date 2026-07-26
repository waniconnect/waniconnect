import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/roles.enum';
import { RolesGuard } from '../auth/roles.guard';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { CreateFilterPresetDto } from './dto/create-filter-preset.dto';
import { UpdateFilterPresetDto } from './dto/update-filter-preset.dto';
import { FilterPresetsService } from './filter-presets.service';
import { VerificationAccessGuard } from '../verification/verification-access.guard';
import { MatchingEssentialsGuard } from '../verification/matching-essentials.guard';

@UseGuards(JwtAuthGuard, RolesGuard, VerificationAccessGuard, MatchingEssentialsGuard)
@Controller('search/filter-presets')
export class FilterPresetsController {
  constructor(private readonly filterPresetsService: FilterPresetsService) {}

  @Get()
  @Roles(Role.CANDIDATE, Role.CREATOR)
  list(@Request() req: { user: AuthenticatedUser }) {
    return this.filterPresetsService.list(req.user);
  }

  @Post()
  @Roles(Role.CANDIDATE, Role.CREATOR)
  create(
    @Request() req: { user: AuthenticatedUser },
    @Body() dto: CreateFilterPresetDto,
  ) {
    return this.filterPresetsService.create(req.user, dto);
  }

  @Patch(':id')
  @Roles(Role.CANDIDATE, Role.CREATOR)
  rename(
    @Request() req: { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() dto: UpdateFilterPresetDto,
  ) {
    return this.filterPresetsService.rename(req.user, id, dto);
  }

  @Delete(':id')
  @Roles(Role.CANDIDATE, Role.CREATOR)
  remove(
    @Request() req: { user: AuthenticatedUser },
    @Param('id') id: string,
  ) {
    return this.filterPresetsService.remove(req.user, id);
  }
}
