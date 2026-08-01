-- Invite direction: candidate-claim vs creator-join (one of each per profile).
CREATE TYPE "InviteDirection" AS ENUM ('TO_CANDIDATE', 'TO_CREATOR');

ALTER TABLE "profile_invites"
  ADD COLUMN IF NOT EXISTS "direction" "InviteDirection" NOT NULL DEFAULT 'TO_CANDIDATE';

ALTER TABLE "profile_invites"
  ADD COLUMN IF NOT EXISTS "creatorRelation" TEXT;

ALTER TABLE "profile_invites"
  ADD COLUMN IF NOT EXISTS "invitePhoneCountryCode" TEXT;

-- Drop old one-invite-per-profile unique; allow one invite per (profile, direction).
ALTER TABLE "profile_invites" DROP CONSTRAINT IF EXISTS "profile_invites_profileId_key";

CREATE UNIQUE INDEX IF NOT EXISTS "profile_invites_profileId_direction_key"
  ON "profile_invites"("profileId", "direction");
