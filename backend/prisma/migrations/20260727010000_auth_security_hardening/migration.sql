-- Auth hardening: JWT revocation + OTP attempt tracking / signup proof consumption
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "tokenVersion" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "otp_codes" ADD COLUMN IF NOT EXISTS "attemptCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "otp_codes" ADD COLUMN IF NOT EXISTS "consumedAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "otp_codes_email_purpose_createdAt_idx"
  ON "otp_codes"("email", "purpose", "createdAt");
CREATE INDEX IF NOT EXISTS "otp_codes_phone_phoneCountryCode_purpose_createdAt_idx"
  ON "otp_codes"("phone", "phoneCountryCode", "purpose", "createdAt");
CREATE INDEX IF NOT EXISTS "otp_codes_userId_purpose_createdAt_idx"
  ON "otp_codes"("userId", "purpose", "createdAt");

-- Allow invites that have not been emailed yet (no auto-send on creator signup).
ALTER TABLE "profile_invites" ALTER COLUMN "lastSentAt" DROP NOT NULL;
ALTER TABLE "profile_invites" ALTER COLUMN "lastSentAt" DROP DEFAULT;
