-- AlterTable
ALTER TABLE "profiles"
ADD COLUMN "birthLatitude" DECIMAL(9,6),
ADD COLUMN "birthLongitude" DECIMAL(9,6),
ADD COLUMN "birthTimezone" TEXT;

-- CreateTable
CREATE TABLE "kundali_profile_data" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "firstName" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "timeOfBirth" TEXT,
    "birthPlace" TEXT,
    "birthLatitude" DECIMAL(9,6),
    "birthLongitude" DECIMAL(9,6),
    "birthTimezone" TEXT,
    "astroDataJson" JSONB,
    "dataHash" TEXT,
    "ruleVersion" TEXT,
    "computedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "kundali_profile_data_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kundali_matches" (
    "id" TEXT NOT NULL,
    "boyProfileId" TEXT NOT NULL,
    "girlProfileId" TEXT NOT NULL,
    "inputHash" TEXT NOT NULL,
    "ruleVersion" TEXT NOT NULL,
    "totalScore" DECIMAL(5,2) NOT NULL,
    "maxScore" DECIMAL(5,2) NOT NULL DEFAULT 36,
    "gunaRowsJson" JSONB NOT NULL,
    "boyMangalDoshaJson" JSONB,
    "girlMangalDoshaJson" JSONB,
    "metadataJson" JSONB,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "kundali_matches_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "kundali_profile_data_profileId_key" ON "kundali_profile_data"("profileId");

-- CreateIndex
CREATE INDEX "kundali_profile_data_dataHash_idx" ON "kundali_profile_data"("dataHash");

-- CreateIndex
CREATE UNIQUE INDEX "kundali_matches_boyProfileId_girlProfileId_inputHash_ruleVersion_key" ON "kundali_matches"("boyProfileId", "girlProfileId", "inputHash", "ruleVersion");

-- CreateIndex
CREATE INDEX "kundali_matches_boyProfileId_girlProfileId_computedAt_idx" ON "kundali_matches"("boyProfileId", "girlProfileId", "computedAt");

-- CreateIndex
CREATE INDEX "kundali_matches_inputHash_idx" ON "kundali_matches"("inputHash");

-- AddForeignKey
ALTER TABLE "kundali_profile_data" ADD CONSTRAINT "kundali_profile_data_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kundali_matches" ADD CONSTRAINT "kundali_matches_boyProfileId_fkey" FOREIGN KEY ("boyProfileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kundali_matches" ADD CONSTRAINT "kundali_matches_girlProfileId_fkey" FOREIGN KEY ("girlProfileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
