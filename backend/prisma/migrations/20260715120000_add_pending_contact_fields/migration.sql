-- Additive only: pending email/phone for OTP-gated contact updates (no data wipe).

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "pendingEmail" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "pendingPhone" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "pendingPhoneCountryCode" TEXT;
