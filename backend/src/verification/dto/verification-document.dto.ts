import { ArrayNotEmpty, IsArray, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

/** Selfie verification accepts face photos only (no PDF / ID card scans). */
export const VERIFICATION_DOCUMENT_MIME_TYPES = [
  'image/jpeg',
  'image/png',
] as const;

export class PresignVerificationDocumentDto {
  @IsString()
  profileId!: string;

  @IsIn(VERIFICATION_DOCUMENT_MIME_TYPES)
  contentType!: string;

  @IsInt()
  @Min(1)
  @Max(10 * 1024 * 1024)
  fileSizeBytes!: number;

  @IsString()
  @MaxLength(160)
  originalFileName!: string;
}

export class CompleteVerificationDocumentDto {
  @IsString()
  verificationDocumentId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  checksumSha256?: string;
}

export class DecideVerificationDocumentDto {
  @IsIn(['APPROVED', 'REJECTED', 'ON_HOLD'])
  decision!: 'APPROVED' | 'REJECTED' | 'ON_HOLD';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class BulkDecideVerificationDocumentsDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  ids!: string[];

  @IsIn(['APPROVED', 'REJECTED', 'ON_HOLD'])
  decision!: 'APPROVED' | 'REJECTED' | 'ON_HOLD';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
