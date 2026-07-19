-- Additive only: community manager CRM network, notes, and referral status.
-- Does not drop or wipe existing data.

-- CreateEnum
CREATE TYPE "CrmReferralStatus" AS ENUM (
  'NEW',
  'CONTACTED',
  'PROFILE_IN_PROGRESS',
  'READY_TO_MATCH',
  'ON_HOLD',
  'CLOSED'
);

-- AlterTable
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "crmStatus" "CrmReferralStatus" NOT NULL DEFAULT 'NEW';

CREATE INDEX IF NOT EXISTS "users_crmStatus_idx" ON "users"("crmStatus");

-- CreateTable
CREATE TABLE IF NOT EXISTS "community_networks" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "community_networks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "community_network_members" (
    "id" TEXT NOT NULL,
    "networkId" TEXT NOT NULL,
    "communityManagerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "community_network_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "manager_profile_notes" (
    "id" TEXT NOT NULL,
    "managerId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "manager_profile_notes_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "community_network_members_networkId_communityManagerId_key"
  ON "community_network_members"("networkId", "communityManagerId");

CREATE INDEX IF NOT EXISTS "community_network_members_communityManagerId_idx"
  ON "community_network_members"("communityManagerId");

CREATE INDEX IF NOT EXISTS "manager_profile_notes_profileId_createdAt_idx"
  ON "manager_profile_notes"("profileId", "createdAt");

CREATE INDEX IF NOT EXISTS "manager_profile_notes_managerId_idx"
  ON "manager_profile_notes"("managerId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'community_network_members_networkId_fkey'
  ) THEN
    ALTER TABLE "community_network_members"
      ADD CONSTRAINT "community_network_members_networkId_fkey"
      FOREIGN KEY ("networkId") REFERENCES "community_networks"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'community_network_members_communityManagerId_fkey'
  ) THEN
    ALTER TABLE "community_network_members"
      ADD CONSTRAINT "community_network_members_communityManagerId_fkey"
      FOREIGN KEY ("communityManagerId") REFERENCES "community_managers"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'manager_profile_notes_managerId_fkey'
  ) THEN
    ALTER TABLE "manager_profile_notes"
      ADD CONSTRAINT "manager_profile_notes_managerId_fkey"
      FOREIGN KEY ("managerId") REFERENCES "community_managers"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'manager_profile_notes_profileId_fkey'
  ) THEN
    ALTER TABLE "manager_profile_notes"
      ADD CONSTRAINT "manager_profile_notes_profileId_fkey"
      FOREIGN KEY ("profileId") REFERENCES "profiles"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
