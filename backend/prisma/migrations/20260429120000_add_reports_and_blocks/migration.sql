-- CreateTable
CREATE TABLE "profile_reports" (
    "id" TEXT NOT NULL,
    "reporterUserId" TEXT NOT NULL,
    "targetProfileId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "profile_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_blocks" (
    "id" TEXT NOT NULL,
    "blockerUserId" TEXT NOT NULL,
    "blockedProfileId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "profile_blocks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "profile_reports_reporterUserId_targetProfileId_key" ON "profile_reports"("reporterUserId", "targetProfileId");

-- CreateIndex
CREATE INDEX "profile_reports_targetProfileId_idx" ON "profile_reports"("targetProfileId");

-- CreateIndex
CREATE UNIQUE INDEX "profile_blocks_blockerUserId_blockedProfileId_key" ON "profile_blocks"("blockerUserId", "blockedProfileId");

-- CreateIndex
CREATE INDEX "profile_blocks_blockerUserId_idx" ON "profile_blocks"("blockerUserId");

-- AddForeignKey
ALTER TABLE "profile_reports" ADD CONSTRAINT "profile_reports_reporterUserId_fkey" FOREIGN KEY ("reporterUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_reports" ADD CONSTRAINT "profile_reports_targetProfileId_fkey" FOREIGN KEY ("targetProfileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_blocks" ADD CONSTRAINT "profile_blocks_blockerUserId_fkey" FOREIGN KEY ("blockerUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_blocks" ADD CONSTRAINT "profile_blocks_blockedProfileId_fkey" FOREIGN KEY ("blockedProfileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
