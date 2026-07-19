-- V2 community CRM: org staff, adopt, intros (additive only)

DO $$ BEGIN
  CREATE TYPE "CommunityOrgRole" AS ENUM ('ADMIN', 'STAFF');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "CommunityAdoptStatus" AS ENUM ('PENDING', 'APPROVED', 'DENIED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "CommunityIntroStatus" AS ENUM ('PENDING', 'SHARED', 'DECLINED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'ADOPT_REQUEST';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'INTRO_PROPOSAL';

CREATE TABLE IF NOT EXISTS "community_org_members" (
    "id" TEXT NOT NULL,
    "communityManagerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "CommunityOrgRole" NOT NULL DEFAULT 'STAFF',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "community_org_members_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "community_adopt_requests" (
    "id" TEXT NOT NULL,
    "requestingManagerId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "status" "CommunityAdoptStatus" NOT NULL DEFAULT 'PENDING',
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3),
    CONSTRAINT "community_adopt_requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "community_intros" (
    "id" TEXT NOT NULL,
    "requestingManagerId" TEXT NOT NULL,
    "profileAId" TEXT NOT NULL,
    "profileBId" TEXT NOT NULL,
    "note" TEXT,
    "status" "CommunityIntroStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "community_intros_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "community_org_members_communityManagerId_userId_key"
  ON "community_org_members"("communityManagerId", "userId");
CREATE INDEX IF NOT EXISTS "community_org_members_userId_idx"
  ON "community_org_members"("userId");

CREATE UNIQUE INDEX IF NOT EXISTS "community_adopt_requests_requestingManagerId_profileId_key"
  ON "community_adopt_requests"("requestingManagerId", "profileId");
CREATE INDEX IF NOT EXISTS "community_adopt_requests_profileId_status_idx"
  ON "community_adopt_requests"("profileId", "status");

CREATE INDEX IF NOT EXISTS "community_intros_requestingManagerId_createdAt_idx"
  ON "community_intros"("requestingManagerId", "createdAt");
CREATE INDEX IF NOT EXISTS "community_intros_profileAId_idx" ON "community_intros"("profileAId");
CREATE INDEX IF NOT EXISTS "community_intros_profileBId_idx" ON "community_intros"("profileBId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'community_org_members_communityManagerId_fkey') THEN
    ALTER TABLE "community_org_members"
      ADD CONSTRAINT "community_org_members_communityManagerId_fkey"
      FOREIGN KEY ("communityManagerId") REFERENCES "community_managers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'community_org_members_userId_fkey') THEN
    ALTER TABLE "community_org_members"
      ADD CONSTRAINT "community_org_members_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'community_adopt_requests_requestingManagerId_fkey') THEN
    ALTER TABLE "community_adopt_requests"
      ADD CONSTRAINT "community_adopt_requests_requestingManagerId_fkey"
      FOREIGN KEY ("requestingManagerId") REFERENCES "community_managers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'community_adopt_requests_profileId_fkey') THEN
    ALTER TABLE "community_adopt_requests"
      ADD CONSTRAINT "community_adopt_requests_profileId_fkey"
      FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'community_intros_requestingManagerId_fkey') THEN
    ALTER TABLE "community_intros"
      ADD CONSTRAINT "community_intros_requestingManagerId_fkey"
      FOREIGN KEY ("requestingManagerId") REFERENCES "community_managers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'community_intros_profileAId_fkey') THEN
    ALTER TABLE "community_intros"
      ADD CONSTRAINT "community_intros_profileAId_fkey"
      FOREIGN KEY ("profileAId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'community_intros_profileBId_fkey') THEN
    ALTER TABLE "community_intros"
      ADD CONSTRAINT "community_intros_profileBId_fkey"
      FOREIGN KEY ("profileBId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
