-- Invite email verification: signup-style link (not 6-digit OTP).
ALTER TABLE "profile_invites" ADD COLUMN IF NOT EXISTS "emailVerificationTokenHash" TEXT;
ALTER TABLE "profile_invites" ADD COLUMN IF NOT EXISTS "emailVerificationExpiresAt" TIMESTAMP(3);
ALTER TABLE "profile_invites" ADD COLUMN IF NOT EXISTS "emailVerificationSentAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "profile_invites_emailVerificationTokenHash_idx"
  ON "profile_invites"("emailVerificationTokenHash");
