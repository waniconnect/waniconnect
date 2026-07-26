-- AlterTable
ALTER TABLE "profile_invites" ADD COLUMN IF NOT EXISTS "emailOtpVerifiedAt" TIMESTAMP(3);
ALTER TABLE "profile_invites" ADD COLUMN IF NOT EXISTS "phoneOtpVerifiedAt" TIMESTAMP(3);

-- Backfill email verification from legacy otpVerifiedAt
UPDATE "profile_invites"
SET "emailOtpVerifiedAt" = "otpVerifiedAt"
WHERE "otpVerifiedAt" IS NOT NULL AND "emailOtpVerifiedAt" IS NULL;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "InviteOtpChannel" AS ENUM ('EMAIL', 'WHATSAPP');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- AlterTable
ALTER TABLE "invite_otps" ADD COLUMN IF NOT EXISTS "channel" "InviteOtpChannel" NOT NULL DEFAULT 'EMAIL';

CREATE INDEX IF NOT EXISTS "invite_otps_inviteId_channel_createdAt_idx"
  ON "invite_otps"("inviteId", "channel", "createdAt");
