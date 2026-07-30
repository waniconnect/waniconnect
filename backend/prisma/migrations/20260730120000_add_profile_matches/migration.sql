-- CreateTable
CREATE TABLE "profile_matches" (
    "id" TEXT NOT NULL,
    "profileLowId" TEXT NOT NULL,
    "profileHighId" TEXT NOT NULL,
    "matchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "matchedByUserId" TEXT,
    "endedAt" TIMESTAMP(3),
    "endedByUserId" TEXT,

    CONSTRAINT "profile_matches_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "profile_matches_profileLowId_profileHighId_key" ON "profile_matches"("profileLowId", "profileHighId");

-- CreateIndex
CREATE INDEX "profile_matches_profileLowId_endedAt_idx" ON "profile_matches"("profileLowId", "endedAt");

-- CreateIndex
CREATE INDEX "profile_matches_profileHighId_endedAt_idx" ON "profile_matches"("profileHighId", "endedAt");

-- AddForeignKey
ALTER TABLE "profile_matches" ADD CONSTRAINT "profile_matches_profileLowId_fkey" FOREIGN KEY ("profileLowId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_matches" ADD CONSTRAINT "profile_matches_profileHighId_fkey" FOREIGN KEY ("profileHighId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
