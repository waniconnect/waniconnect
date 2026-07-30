import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { SEARCH_INCOME_RANGE_VALUES, SEARCH_SORT_VALUES } from '../search.constants';

export class SearchQueryDto {
  @IsOptional() @IsString() q?: string;

  /** discover = browse (+ optional session filters). forYou = partner-pref recommendations. */
  @IsOptional()
  @IsIn(['discover', 'forYou'])
  mode?: 'discover' | 'forYou';

  /** Lives or works in (CSV free text). Matches current + work city. */
  @IsOptional() @IsString() locations?: string;
  /** Invitation / contact address city (CSV free text). Matches profile addresses. */
  @IsOptional() @IsString() invitationCities?: string;
  /** @deprecated Prefer invitationCities. Kept for older clients/presets. */
  @IsOptional() @IsString() workLocations?: string;
  /** Work from Office / Hybrid / WFH (CSV). */
  @IsOptional() @IsString() workType?: string;
  @IsOptional() @IsString() countries?: string;
  @IsOptional() @IsString() marital?: string;
  @IsOptional() @IsString() gotra?: string;
  @IsOptional() @IsString() kuldevi?: string;
  @IsOptional() @IsString() motherTongue?: string;
  @IsOptional() @IsString() manglik?: string;
  @IsOptional() @IsString() complexion?: string;
  @IsOptional() @IsString() bloodGroup?: string;
  @IsOptional() @IsString() education?: string;
  @IsOptional() @IsString() occupation?: string;
  @IsOptional() @IsString() empStatus?: string;
  @IsOptional() @IsIn([...SEARCH_INCOME_RANGE_VALUES]) income?: string;
  @IsOptional() @IsString() diet?: string;
  @IsOptional() @IsString() smoking?: string;
  @IsOptional() @IsString() drinking?: string;
  @IsOptional() @IsString() exercise?: string;
  @IsOptional() @IsString() hobbies?: string;
  @IsOptional() @IsString() familyType?: string;

  @IsOptional() @IsInt() @Min(18) @Max(80) @Type(() => Number)
  ageMin?: number;

  @IsOptional() @IsInt() @Min(18) @Max(80) @Type(() => Number)
  ageMax?: number;

  @IsOptional() @IsInt() @Min(130) @Max(220) @Type(() => Number)
  heightMin?: number;

  @IsOptional() @IsInt() @Min(130) @Max(220) @Type(() => Number)
  heightMax?: number;

  @IsOptional()
  @IsIn([...SEARCH_SORT_VALUES])
  sort?: (typeof SEARCH_SORT_VALUES)[number];

  @IsOptional() @IsInt() @Min(1) @Type(() => Number)
  page?: number;

  @IsOptional() @IsInt() @Min(1) @Max(100) @Type(() => Number)
  limit?: number;
}
