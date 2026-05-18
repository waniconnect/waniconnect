import { IsEmail, IsIn, IsOptional, IsString, Matches, MinLength } from 'class-validator';

export class StaffBulkSignupItemDto {
  @IsIn(['Self', 'Son', 'Daughter', 'Brother', 'Sister', 'Other'])
  profileFor!: string;

  @IsOptional()
  @IsString()
  profileForOther?: string;

  @IsOptional()
  @IsString()
  nameTitle?: string;

  @IsOptional()
  @IsString()
  nameTitleOther?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @Matches(/^\+?\d{10,15}$/)
  phone?: string;

  @IsOptional()
  @IsIn(['Male', 'Female'])
  gender?: string;

  @IsOptional()
  @IsString()
  dob?: string;

  @MinLength(8)
  password!: string;

  @IsOptional()
  @IsString()
  creatorTitle?: string;

  @IsOptional()
  @IsString()
  creatorTitleOther?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  creatorName?: string;

  @IsOptional()
  @Matches(/^\+?\d{10,15}$/)
  creatorPhone?: string;

  @IsOptional()
  @IsEmail()
  creatorEmail?: string;

  @IsOptional()
  @IsIn(['Male', 'Female'])
  creatorGender?: string;

  @IsOptional()
  @IsString()
  creatorRelation?: string;
}
