-- AlterTable
ALTER TABLE "profile_invites" ADD COLUMN IF NOT EXISTS "lastSentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "profile_invites" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Backfill lastSentAt from createdAt for existing rows
UPDATE "profile_invites" SET "lastSentAt" = "createdAt" WHERE "lastSentAt" IS NULL OR "lastSentAt" = CURRENT_TIMESTAMP;
UPDATE "profile_invites" SET "updatedAt" = COALESCE("acceptedAt", "createdAt");
