-- Profile verification and private masked-Aadhaar document workflow.
-- Additive migration: all profiles start as DOCUMENT_PENDING until Aadhaar is approved.

DO $$ BEGIN
  CREATE TYPE "ProfileVerificationStatus" AS ENUM (
    'DOCUMENT_PENDING',
    'PENDING_REVIEW',
    'APPROVED',
    'REJECTED',
    'ON_HOLD'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "VerificationDocumentStatus" AS ENUM (
    'PENDING_UPLOAD',
    'PENDING_REVIEW',
    'APPROVED',
    'REJECTED',
    'EXPIRED',
    'PURGED'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TYPE "AdminAuditEntityType" ADD VALUE IF NOT EXISTS 'PROFILE_VERIFICATION';

ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "contactVerificationDeadline" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "verificationHeldAt" TIMESTAMP(3);

ALTER TABLE "profiles"
  ADD COLUMN IF NOT EXISTS "candidateEmailVerified" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "verificationStatus" "ProfileVerificationStatus" NOT NULL DEFAULT 'DOCUMENT_PENDING',
  ADD COLUMN IF NOT EXISTS "verificationGrandfatheredAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "verificationSubmittedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "verificationReviewedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "verificationReviewedByUserId" TEXT,
  ADD COLUMN IF NOT EXISTS "verificationDecisionReason" TEXT;

CREATE TABLE IF NOT EXISTS "verification_documents" (
  "id" TEXT NOT NULL,
  "profileId" TEXT NOT NULL,
  "uploadedByUserId" TEXT NOT NULL,
  "reviewedByUserId" TEXT,
  "status" "VerificationDocumentStatus" NOT NULL DEFAULT 'PENDING_UPLOAD',
  "storageKey" TEXT NOT NULL,
  "originalFileName" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "byteSize" INTEGER NOT NULL,
  "checksumSha256" TEXT,
  "submittedAt" TIMESTAMP(3),
  "uploadExpiresAt" TIMESTAMP(3) NOT NULL,
  "reviewedAt" TIMESTAMP(3),
  "decisionReason" TEXT,
  "deleteAfter" TIMESTAMP(3),
  "purgedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "verification_documents_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "verification_documents_storageKey_key"
  ON "verification_documents"("storageKey");
CREATE INDEX IF NOT EXISTS "verification_documents_profileId_createdAt_idx"
  ON "verification_documents"("profileId", "createdAt");
CREATE INDEX IF NOT EXISTS "verification_documents_status_submittedAt_idx"
  ON "verification_documents"("status", "submittedAt");
CREATE INDEX IF NOT EXISTS "verification_documents_status_deleteAfter_idx"
  ON "verification_documents"("status", "deleteAfter");
CREATE INDEX IF NOT EXISTS "verification_documents_uploadExpiresAt_idx"
  ON "verification_documents"("uploadExpiresAt");
CREATE INDEX IF NOT EXISTS "profiles_verificationStatus_verificationSubmittedAt_idx"
  ON "profiles"("verificationStatus", "verificationSubmittedAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'verification_documents_profileId_fkey'
  ) THEN
    ALTER TABLE "verification_documents"
      ADD CONSTRAINT "verification_documents_profileId_fkey"
      FOREIGN KEY ("profileId") REFERENCES "profiles"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'verification_documents_uploadedByUserId_fkey'
  ) THEN
    ALTER TABLE "verification_documents"
      ADD CONSTRAINT "verification_documents_uploadedByUserId_fkey"
      FOREIGN KEY ("uploadedByUserId") REFERENCES "users"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'verification_documents_reviewedByUserId_fkey'
  ) THEN
    ALTER TABLE "verification_documents"
      ADD CONSTRAINT "verification_documents_reviewedByUserId_fkey"
      FOREIGN KEY ("reviewedByUserId") REFERENCES "users"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
