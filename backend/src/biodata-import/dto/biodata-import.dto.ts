import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsObject,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const BIODATA_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'application/pdf',
] as const;

export class PresignBiodataImportDto {
  @IsString()
  profileId!: string;

  @IsIn(BIODATA_MIME_TYPES)
  contentType!: string;

  @IsInt()
  @Min(1)
  @Max(10 * 1024 * 1024)
  fileSizeBytes!: number;

  @IsString()
  @MaxLength(160)
  originalFileName!: string;
}

export class CompleteBiodataImportDto {
  @IsOptional()
  @IsString()
  @Matches(/^[a-fA-F0-9]{64}$/)
  checksumSha256?: string;
}

export class ApplyBiodataImportDto {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(250)
  @IsString({ each: true })
  selectedPaths!: string[];

  @IsOptional()
  @IsObject()
  values?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  locations?: Record<string, unknown>;
}
