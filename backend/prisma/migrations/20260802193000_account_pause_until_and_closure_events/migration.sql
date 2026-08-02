-- AlterTable
ALTER TABLE "user_settings" ADD COLUMN IF NOT EXISTS "accountPausedUntil" TIMESTAMP(3);

-- CreateTable
CREATE TABLE IF NOT EXISTS "account_closure_events" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "reasonCode" TEXT,
    "reasonDetail" TEXT,
    "marriedViaApp" BOOLEAN,
    "partnerName" TEXT,
    "storyText" TEXT,
    "botherReasons" JSONB,
    "feedbackText" TEXT,
    "pauseDays" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "account_closure_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "account_closure_events_userId_createdAt_idx" ON "account_closure_events"("userId", "createdAt");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'account_closure_events_userId_fkey'
  ) THEN
    ALTER TABLE "account_closure_events"
      ADD CONSTRAINT "account_closure_events_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
