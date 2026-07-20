-- AlterTable
ALTER TABLE "profile_reports" ADD COLUMN IF NOT EXISTS "assignedToUserId" TEXT;
ALTER TABLE "profile_reports" ADD COLUMN IF NOT EXISTS "adminNotes" TEXT;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "profile_reports_assignedToUserId_isResolved_idx" ON "profile_reports"("assignedToUserId", "isResolved");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profile_reports_assignedToUserId_fkey'
  ) THEN
    ALTER TABLE "profile_reports"
      ADD CONSTRAINT "profile_reports_assignedToUserId_fkey"
      FOREIGN KEY ("assignedToUserId") REFERENCES "users"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
