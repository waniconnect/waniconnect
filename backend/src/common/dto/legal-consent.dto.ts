import { Equals, IsBoolean, IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';

/** Coerce common truthy payload shapes from older clients / form posts. */
function toBoolean(value: unknown): unknown {
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === '1' || value === 1) return true;
  if (value === 'false' || value === '0' || value === 0) return false;
  return value;
}

/**
 * Shared affirmative legal consent fields for account creation / invite claim.
 * One checkbox on the client maps to legalConsentAccepted=true.
 */
export class LegalConsentFieldsDto {
  @Transform(({ value }) => toBoolean(value))
  @IsBoolean()
  @Equals(true, {
    message: 'You must accept the Privacy Policy, Terms, and Usage Policy to continue.',
  })
  legalConsentAccepted!: boolean;

  /** Optional client echo of the notice version shown (audit aid). */
  @IsOptional()
  @IsString()
  legalConsentPolicyVersion?: string;
}
