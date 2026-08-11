-- Google Play early-access waitlist (additive; safe for staging migrate + prod manual apply)
DO $$ BEGIN
  CREATE TYPE "PlayEarlyAccessStatus" AS ENUM ('PENDING', 'INVITED', 'DECLINED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "play_early_access_requests" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "status" "PlayEarlyAccessStatus" NOT NULL DEFAULT 'PENDING',
    "source" TEXT,
    "userAgent" TEXT,
    "adminNotes" TEXT,
    "invitedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "play_early_access_requests_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "play_early_access_requests_email_key" ON "play_early_access_requests"("email");
CREATE INDEX IF NOT EXISTS "play_early_access_requests_status_createdAt_idx" ON "play_early_access_requests"("status", "createdAt");
