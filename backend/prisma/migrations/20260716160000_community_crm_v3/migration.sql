-- V3 community CRM (additive only — no drops / no data wipe)

DO $$ BEGIN
  CREATE TYPE "CommunityIntroSideResponse" AS ENUM ('PENDING', 'APPROVED', 'DECLINED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "CommunityAuditAction" AS ENUM (
    'VIEW_PROFILE', 'ADD_NOTE', 'UPDATE_CRM_STATUS', 'REQUEST_ADOPT',
    'CREATE_INTRO', 'RESPOND_INTRO', 'ASSIGN_REFERRAL', 'EXPORT_CSV',
    'ADD_TEAM_MEMBER', 'REMOVE_TEAM_MEMBER'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TYPE "CommunityIntroStatus" ADD VALUE IF NOT EXISTS 'CONNECTED';
ALTER TYPE "CommunityIntroStatus" ADD VALUE IF NOT EXISTS 'EXPIRED';

ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'INTRO_UPDATE';

ALTER TABLE "community_intros" ADD COLUMN IF NOT EXISTS "responseA" "CommunityIntroSideResponse" NOT NULL DEFAULT 'PENDING';
ALTER TABLE "community_intros" ADD COLUMN IF NOT EXISTS "responseB" "CommunityIntroSideResponse" NOT NULL DEFAULT 'PENDING';
ALTER TABLE "community_intros" ADD COLUMN IF NOT EXISTS "respondedAtA" TIMESTAMP(3);
ALTER TABLE "community_intros" ADD COLUMN IF NOT EXISTS "respondedAtB" TIMESTAMP(3);
ALTER TABLE "community_intros" ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP(3);
ALTER TABLE "community_intros" ADD COLUMN IF NOT EXISTS "createdByUserId" TEXT;

CREATE INDEX IF NOT EXISTS "community_intros_status_idx" ON "community_intros"("status");

CREATE TABLE IF NOT EXISTS "community_referral_assignments" (
    "id" TEXT NOT NULL,
    "communityManagerId" TEXT NOT NULL,
    "referredUserId" TEXT NOT NULL,
    "assigneeUserId" TEXT NOT NULL,
    "dueAt" TIMESTAMP(3),
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "community_referral_assignments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "community_crm_audit_logs" (
    "id" TEXT NOT NULL,
    "communityManagerId" TEXT NOT NULL,
    "actorUserId" TEXT NOT NULL,
    "action" "CommunityAuditAction" NOT NULL,
    "entityType" TEXT,
    "entityId" TEXT,
    "meta" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "community_crm_audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "community_referral_assignments_communityManagerId_referredUserId_key"
  ON "community_referral_assignments"("communityManagerId", "referredUserId");
CREATE INDEX IF NOT EXISTS "community_referral_assignments_assigneeUserId_idx"
  ON "community_referral_assignments"("assigneeUserId");
CREATE INDEX IF NOT EXISTS "community_referral_assignments_dueAt_idx"
  ON "community_referral_assignments"("dueAt");

CREATE INDEX IF NOT EXISTS "community_crm_audit_logs_communityManagerId_createdAt_idx"
  ON "community_crm_audit_logs"("communityManagerId", "createdAt");
CREATE INDEX IF NOT EXISTS "community_crm_audit_logs_actorUserId_createdAt_idx"
  ON "community_crm_audit_logs"("actorUserId", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'community_referral_assignments_communityManagerId_fkey') THEN
    ALTER TABLE "community_referral_assignments"
      ADD CONSTRAINT "community_referral_assignments_communityManagerId_fkey"
      FOREIGN KEY ("communityManagerId") REFERENCES "community_managers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'community_referral_assignments_assigneeUserId_fkey') THEN
    ALTER TABLE "community_referral_assignments"
      ADD CONSTRAINT "community_referral_assignments_assigneeUserId_fkey"
      FOREIGN KEY ("assigneeUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'community_crm_audit_logs_communityManagerId_fkey') THEN
    ALTER TABLE "community_crm_audit_logs"
      ADD CONSTRAINT "community_crm_audit_logs_communityManagerId_fkey"
      FOREIGN KEY ("communityManagerId") REFERENCES "community_managers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'community_crm_audit_logs_actorUserId_fkey') THEN
    ALTER TABLE "community_crm_audit_logs"
      ADD CONSTRAINT "community_crm_audit_logs_actorUserId_fkey"
      FOREIGN KEY ("actorUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
