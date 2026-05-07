import { IsIn, IsOptional, IsString } from 'class-validator';

export class Step1Dto {
  @IsOptional()
  @IsIn(['Self', 'Son', 'Daughter', 'Brother', 'Sister', 'Other'])
  profileFor?: string;

  @IsOptional()
  @IsString()
  profileForOther?: string;

  @IsOptional()
  @IsString()
  creatorRelation?: string;

  @IsOptional()
  @IsString()
  candidateTitle?: string;

  @IsOptional()
  @IsString()
  candidateTitleOther?: string;

  @IsOptional()
  @IsString()
  candidateFullName?: string;

  @IsOptional()
  @IsString()
  candidateEmail?: string;

  @IsOptional()
  @IsString()
  candidatePhone?: string;

  @IsOptional()
  @IsString()
  candidateGender?: string;

  @IsOptional()
  @IsString()
  candidateDateOfBirth?: string;
}
