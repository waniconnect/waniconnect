import { IsArray, IsOptional, IsString } from 'class-validator';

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
  @IsOptional() @IsString() about?: string;

  // Partner expectations
  @IsOptional() @IsArray() @IsString({ each: true }) expectations?: string[];
  @IsOptional() @IsString() expectationsOther?: string;

  // Kundali
  @IsOptional() @IsString() birthName?: string;
  @IsOptional() @IsString() birthPlace?: string;
  @IsOptional() @IsString() birthTime?: string;
  @IsOptional() @IsString() manglik?: string;
  @IsOptional() @IsString() kundaliAvailable?: string;
  @IsOptional() @IsString() rashi?: string;
  @IsOptional() @IsString() nakshatra?: string;
}
