CREATE TYPE "BiodataImportStatus" AS ENUM (
  'PENDING_UPLOAD',
  'UPLOADED',
  'PROCESSING',
  'READY_FOR_REVIEW',
  'APPLYING',
  'APPLIED',
  'FAILED',
  'CANCELLED',
  'PURGED'
);

CREATE TABLE "biodata_imports" (
  "id" TEXT NOT NULL,
  "profileId" TEXT NOT NULL,
  "uploadedByUserId" TEXT NOT NULL,
  "status" "BiodataImportStatus" NOT NULL DEFAULT 'PENDING_UPLOAD',
  "storageKey" TEXT,
  "originalFileName" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "byteSize" INTEGER NOT NULL,
  "pageCount" INTEGER,
  "checksumSha256" TEXT,
  "detectedLanguages" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "proposedData" JSONB,
  "errorCode" TEXT,
  "errorMessage" TEXT,
  "retryCount" INTEGER NOT NULL DEFAULT 0,
  "nextRetryAt" TIMESTAMP(3),
  "leaseExpiresAt" TIMESTAMP(3),
  "uploadExpiresAt" TIMESTAMP(3) NOT NULL,
  "sourceDeletedAt" TIMESTAMP(3),
  "processedAt" TIMESTAMP(3),
  "appliedAt" TIMESTAMP(3),
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "biodata_imports_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "biodata_import_events" (
  "id" TEXT NOT NULL,
  "biodataImportId" TEXT NOT NULL,
  "actorUserId" TEXT,
  "action" TEXT NOT NULL,
  "details" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "biodata_import_events_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "biodata_imports_storageKey_key" ON "biodata_imports"("storageKey");
CREATE INDEX "biodata_imports_status_nextRetryAt_createdAt_idx" ON "biodata_imports"("status", "nextRetryAt", "createdAt");
CREATE INDEX "biodata_imports_profileId_createdAt_idx" ON "biodata_imports"("profileId", "createdAt");
CREATE INDEX "biodata_imports_expiresAt_idx" ON "biodata_imports"("expiresAt");
CREATE INDEX "biodata_import_events_biodataImportId_createdAt_idx" ON "biodata_import_events"("biodataImportId", "createdAt");

ALTER TABLE "biodata_imports"
ADD CONSTRAINT "biodata_imports_profileId_fkey"
FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "biodata_imports"
ADD CONSTRAINT "biodata_imports_uploadedByUserId_fkey"
FOREIGN KEY ("uploadedByUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "biodata_import_events"
ADD CONSTRAINT "biodata_import_events_biodataImportId_fkey"
FOREIGN KEY ("biodataImportId") REFERENCES "biodata_imports"("id") ON DELETE CASCADE ON UPDATE CASCADE;
