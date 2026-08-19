-- Additive only: partner lifecycle enum + optional columns (no data loss)
DO $$ BEGIN
  CREATE TYPE "PartnerProfileLifecycle" AS ENUM (
    'IMPORTED',
    'CONTACTED',
    'INVITED',
    'CLAIMED',
    'PROFILE_COMPLETED',
    'VERIFIED',
    'ACTIVE',
    'MATCHED',
    'SUCCESS_CLOSED'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "partnerLifecycleStage" "PartnerProfileLifecycle";

ALTER TABLE "community_managers" ADD COLUMN IF NOT EXISTS "logoUrl" TEXT;
ALTER TABLE "community_managers" ADD COLUMN IF NOT EXISTS "whatsappGroups" TEXT;
