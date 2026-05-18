-- Add profile visit event tracking for dashboard visitors/analytics.
-- Safe additive migration: creates a new table and indexes only.

CREATE TABLE "profile_visits" (
    "id" TEXT NOT NULL,
    "viewerUserId" TEXT NOT NULL,
    "targetProfileId" TEXT NOT NULL,
    "viewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profile_visits_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "profile_visits_targetProfileId_viewedAt_idx" ON "profile_visits"("targetProfileId", "viewedAt");
CREATE INDEX "profile_visits_viewerUserId_viewedAt_idx" ON "profile_visits"("viewerUserId", "viewedAt");
CREATE INDEX "profile_visits_viewerUserId_targetProfileId_viewedAt_idx" ON "profile_visits"("viewerUserId", "targetProfileId", "viewedAt");

ALTER TABLE "profile_visits" ADD CONSTRAINT "profile_visits_viewerUserId_fkey"
FOREIGN KEY ("viewerUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "profile_visits" ADD CONSTRAINT "profile_visits_targetProfileId_fkey"
FOREIGN KEY ("targetProfileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
