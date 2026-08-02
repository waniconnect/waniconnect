import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { BugReportCategory, BugReportPageArea } from '../../prisma/client';

export class BugReportAttachmentDto {
  @IsString()
  @MaxLength(512)
  storageKey!: string;

  @IsString()
  @MaxLength(1024)
  url!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  contentType?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10 * 1024 * 1024)
  fileSizeBytes?: number;
}

export class CreateBugReportDto {
  @IsEnum(BugReportCategory)
  category!: BugReportCategory;

  @IsEnum(BugReportPageArea)
  pageArea!: BugReportPageArea;

  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  description!: string;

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

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(4)
  @ValidateNested({ each: true })
  @Type(() => BugReportAttachmentDto)
  attachments?: BugReportAttachmentDto[];
}
