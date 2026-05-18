ALTER TABLE "profile_reports"
ADD COLUMN "reporterEmail" TEXT,
ADD COLUMN "isResolved" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "resolvedAt" TIMESTAMP(3),
ADD COLUMN "resolvedByUserId" TEXT;

UPDATE "profile_reports" pr
SET "reporterEmail" = COALESCE(u."email", '')
FROM "users" u
WHERE pr."reporterUserId" = u."id";

ALTER TABLE "profile_reports"
ALTER COLUMN "reporterEmail" SET NOT NULL;

CREATE INDEX "profile_reports_targetProfileId_isResolved_idx" ON "profile_reports"("targetProfileId", "isResolved");
CREATE INDEX "profile_reports_isResolved_createdAt_idx" ON "profile_reports"("isResolved", "createdAt");
