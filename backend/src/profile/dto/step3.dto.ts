import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class ProfilePhotoItemDto {
  @IsOptional() @IsString() storageKey?: string;
  @IsOptional() @IsString() url?: string;
  @IsOptional() @IsString() caption?: string;
  @IsOptional() @IsInt() sortOrder?: number;
  @IsOptional() @IsBoolean() isPrimary?: boolean;
}

// Step 3 — Personal Details
export class Step3Dto {
  // Physical
  @IsOptional() @IsString() complexion?: string;
  @IsOptional() @IsString() height?: string;
  @IsOptional() @IsString() bloodGroup?: string;
  @IsOptional() @IsString() disability?: string;
  @IsOptional() @IsString() disabilityOther?: string;

  // Lifestyle
  @IsOptional() @IsString() diet?: string;
  @IsOptional() @IsString() exercise?: string;
  @IsOptional() @IsString() smoking?: string;
  @IsOptional() @IsString() drinking?: string;

  // Interests
  @IsOptional() @IsArray() @IsString({ each: true }) hobbies?: string[];

  @IsOptional() @IsArray() @IsString({ each: true }) favCuisine?: string[];
  @IsOptional() @IsString() favCuisineOther?: string;

  @IsOptional() @IsArray() @IsString({ each: true }) favMusic?: string[];
  @IsOptional() @IsString() favMusicOther?: string;

  @IsOptional() @IsArray() @IsString({ each: true }) favSports?: string[];
  @IsOptional() @IsString() favSportsOther?: string;

  @IsOptional() @IsArray() @IsString({ each: true }) languagesKnown?: string[];
  @IsOptional() @IsString() languagesKnownOther?: string;

  @IsOptional() @IsArray() @IsString({ each: true }) favMovies?: string[];
  @IsOptional() @IsString() favMoviesOther?: string;

  @IsOptional() @IsArray() @IsString({ each: true }) favTravel?: string[];
  @IsOptional() @IsString() favTravelOther?: string;

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => ProfilePhotoItemDto)
  photos?: ProfilePhotoItemDto[];
}
