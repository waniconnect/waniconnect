ALTER TABLE "profile_invites"
  ADD COLUMN IF NOT EXISTS "invitePhoneCountryCode" TEXT;
