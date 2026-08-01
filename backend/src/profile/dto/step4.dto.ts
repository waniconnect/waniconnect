import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class EducationItemDto {
  @IsOptional() @IsString() level?: string;
  @IsOptional() @IsString() levelOther?: string;
  @IsOptional() @IsString() degreeType?: string;
  @IsOptional() @IsString() degreeTypeOther?: string;
  @IsOptional() @IsString() fieldOfStudy?: string;
  @IsOptional() @IsString() collegeName?: string;
  @IsOptional() @IsString() universityName?: string;
  @IsOptional() @IsString() collegeDomain?: string;
  @IsOptional() @IsString() collegeLogoUrl?: string;
  @IsOptional() @IsString() collegeCity?: string;
  @IsOptional() @IsString() collegeCityOther?: string;
  @IsOptional() @IsString() collegeState?: string;
  @IsOptional() @IsString() collegeStateOther?: string;
  @IsOptional() @IsString() collegeCountry?: string;
  @IsOptional() @IsString() collegeCountryOther?: string;
  @IsOptional() @IsString() cgpa?: string;
  @IsOptional() @IsString() passingYear?: string;
  @IsOptional() @IsInt() sortOrder?: number;
}

export class EmploymentItemDto {
  @IsOptional() @IsString() designation?: string;
  @IsOptional() @IsString() employerType?: string;
  @IsOptional() @IsString() companyName?: string;
  @IsOptional() @IsString() companyDomain?: string;
  @IsOptional() @IsString() companyLogoUrl?: string;
  @IsOptional() @IsString() companyAddress?: string;
  @IsOptional() @IsString() annualIncome?: string;
  @IsOptional() @IsString() annualIncomeCurrency?: string;
  @IsOptional() @IsString() workCity?: string;
  @IsOptional() @IsString() workCityOther?: string;
  @IsOptional() @IsString() workState?: string;
  @IsOptional() @IsString() workStateOther?: string;
  @IsOptional() @IsString() workCountry?: string;
  @IsOptional() @IsString() workCountryOther?: string;
  @IsOptional() @IsBoolean() isCurrent?: boolean;
  @IsOptional() @IsInt() sortOrder?: number;
}

export class BusinessItemDto {
  @IsOptional() @IsString() businessName?: string;
  @IsOptional() @IsString() businessAddress?: string;
  @IsOptional() @IsString() businessType?: string;
  @IsOptional() @IsString() businessTypeOther?: string;
  @IsOptional() @IsString() businessNature?: string;
  @IsOptional() @IsString() annualTurnover?: string;
  @IsOptional() @IsString() annualTurnoverCurrency?: string;
  @IsOptional() @IsString() employeeCount?: string;
  @IsOptional() @IsBoolean() isCurrent?: boolean;
  @IsOptional() @IsInt() sortOrder?: number;
}

export class IncomeSourceItemDto {
  @IsOptional() @IsString() source?: string;
  @IsOptional() @IsString() sourceOther?: string;
  @IsOptional() @IsString() amount?: string;
  @IsOptional() @IsString() amountCurrency?: string;
  @IsOptional() @IsInt() sortOrder?: number;
}

// Step 4 — Career & Education
export class Step4Dto {
  // Employment meta
  @IsOptional() @IsString() employmentStatus?: string;
  @IsOptional() @IsString() workType?: string;
  @IsOptional() @IsString() leaveDays?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) leaveDaysCustom?: string[];
  @IsOptional() @IsString() occupation?: string;
  @IsOptional() @IsString() annualIncome?: string;
  @IsOptional() @IsString() annualIncomeCurrency?: string;
  @IsOptional() @IsString() workCity?: string;
  @IsOptional() @IsString() workCityOther?: string;
  @IsOptional() @IsString() workState?: string;
  @IsOptional() @IsString() workStateOther?: string;
  @IsOptional() @IsString() workCountry?: string;
  @IsOptional() @IsString() workCountryOther?: string;
  @IsOptional() @IsNumber() @Min(-90) @Max(90) workLatitude?: number | null;
  @IsOptional() @IsNumber() @Min(-180) @Max(180) workLongitude?: number | null;
  /** Optional: update residence from career (e.g. remote lives-elsewhere). */
  @IsOptional() @IsString() currentCity?: string;
  @IsOptional() @IsString() currentCityOther?: string;
  @IsOptional() @IsString() currentState?: string;
  @IsOptional() @IsString() currentStateOther?: string;
  @IsOptional() @IsString() currentCountry?: string;
  @IsOptional() @IsString() currentCountryOther?: string;
  @IsOptional() @IsNumber() @Min(-90) @Max(90) currentLatitude?: number | null;
  @IsOptional() @IsNumber() @Min(-180) @Max(180) currentLongitude?: number | null;
  @IsOptional() @IsString() studentCourse?: string;
  @IsOptional() @IsString() expectedYear?: string;
  @IsOptional() @IsString() notWorkingReason?: string;

  // Nested repeatable sections (replace-all strategy)
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(3)
  @ValidateNested({ each: true })
  @Type(() => EducationItemDto)
  educations?: EducationItemDto[];

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => EmploymentItemDto)
  employments?: EmploymentItemDto[];

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => BusinessItemDto)
  businesses?: BusinessItemDto[];

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => IncomeSourceItemDto)
  incomeSources?: IncomeSourceItemDto[];
}
