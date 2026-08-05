-- Additive only: new notification types + who-viewed privacy + verification push pref.
-- Does not drop tables, truncate data, or remove existing enum values.

ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'INTEREST_DECLINED';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'MUTUAL_MATCH';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'PROFILE_VIEWED';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'AADHAAR_APPROVED';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'AADHAAR_REJECTED';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'CANDIDATE_JOINED';

ALTER TABLE "user_settings"
ADD COLUMN IF NOT EXISTS "showWhoViewedProfile" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "user_settings"
ADD COLUMN IF NOT EXISTS "notifVerification" BOOLEAN NOT NULL DEFAULT true;
