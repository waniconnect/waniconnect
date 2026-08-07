import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { FeedbackCategory } from '../../prisma/client';

export class CreateProductFeedbackDto {
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @IsEnum(FeedbackCategory)
  category!: FeedbackCategory;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  whatWorksWell?: string;

  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  suggestions!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  featureWish?: string;

  @IsOptional()
  @IsBoolean()
  wouldRecommend?: boolean;

  @IsOptional()
  @IsBoolean()
  contactOk?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  reporterEmail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  appPath?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  userAgent?: string;
}
