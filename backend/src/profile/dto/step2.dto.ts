import { IsArray, IsNumber, IsOptional, IsString, Matches, Max, Min } from 'class-validator';

// Step 2 — Tell Us About Yourself
export class Step2Dto {
  // Cultural
  @IsOptional() @IsString() community?: string;
  @IsOptional() @IsString() maritalStatus?: string;
  @IsOptional() @IsString() gotra?: string;
  @IsOptional() @IsString() gotraOther?: string;
  @IsOptional() @IsString() kuldevi?: string;
  @IsOptional() @IsString() motherTongue?: string;
  @IsOptional() @IsString() motherTongueOther?: string;
  @IsOptional() @IsString() religiousPractice?: string;
  @IsOptional() @IsString() nativePlace?: string;
  @IsOptional() @IsString() currentCity?: string;
  @IsOptional() @IsString() currentCityOther?: string;
  @IsOptional() @IsString() currentState?: string;
  @IsOptional() @IsString() currentStateOther?: string;
  @IsOptional() @IsString() currentCountry?: string;
  @IsOptional() @IsString() currentCountryOther?: string;
  @IsOptional() @IsNumber() @Min(-90) @Max(90) currentLatitude?: number | null;
  @IsOptional() @IsNumber() @Min(-180) @Max(180) currentLongitude?: number | null;
  @IsOptional() @IsString() about?: string;

  // Partner expectations (soft “looking for” chips — display only)
  @IsOptional() @IsArray() @IsString({ each: true }) expectations?: string[];
  @IsOptional() @IsString() expectationsOther?: string;

  // Partner fit criteria (structured — used for Profile Alignment)
  @IsOptional() @IsNumber() @Min(18) @Max(80) prefAgeMin?: number;
  @IsOptional() @IsNumber() @Min(18) @Max(80) prefAgeMax?: number;
  @IsOptional() @IsString() prefHeightMin?: string;
  @IsOptional() @IsString() prefHeightMax?: string;
  @IsOptional() @IsNumber() @Min(0) @Max(1000) prefIncomeMinLpa?: number;
  @IsOptional() @IsArray() @IsString({ each: true }) prefMaritalStatuses?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) prefEducationLevels?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) prefLocations?: string[];

  // Kundali
  @IsOptional() @IsString() birthName?: string;
  @IsOptional() @IsString() birthPlace?: string;
  @IsOptional() @IsNumber() @Min(-90) @Max(90) birthLatitude?: number;
  @IsOptional() @IsNumber() @Min(-180) @Max(180) birthLongitude?: number;
  @IsOptional() @IsString() birthTimezone?: string;
  @IsOptional()
  @IsString()
  @Matches(/^(?:(0[1-9]|1[0-2]):[0-5]\d (AM|PM)|(?:[01]\d|2[0-3]):[0-5]\d)$/, {
    message: 'birthTime must use hh:mm AM/PM format',
  })
  birthTime?: string;
  @IsOptional() @IsString() manglik?: string;
  @IsOptional() @IsString() kundaliAvailable?: string;
  @IsOptional() @IsString() rashi?: string;
  @IsOptional() @IsString() nakshatra?: string;
}
