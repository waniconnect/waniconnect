-- CreateEnum
CREATE TYPE "BugReportCategory" AS ENUM (
  'CRASH',
  'DISPLAY',
  'FEATURE_BROKEN',
  'ACCOUNT_LOGIN',
  'PROFILE_PHOTOS',
  'CHAT',
  'SEARCH_MATCHING',
  'PERFORMANCE',
  'OTHER'
);

-- CreateEnum
CREATE TYPE "BugReportPageArea" AS ENUM (
  'HOME_DISCOVER',
  'SEARCH',
  'MY_PROFILE',
  'VIEW_PROFILE',
  'CHAT',
  'SETTINGS',
  'AUTH',
  'FAMILY',
  'NOTIFICATIONS',
  'KUNDALI',
  'OTHER'
);

-- CreateEnum
CREATE TYPE "BugReportStatus" AS ENUM (
  'OPEN',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED'
);

-- AlterEnum
ALTER TYPE "AdminAuditEntityType" ADD VALUE 'BUG_REPORT';

-- CreateTable
CREATE TABLE "bug_reports" (
    "id" TEXT NOT NULL,
    "reporterUserId" TEXT NOT NULL,
    "reporterEmail" TEXT,
    "category" "BugReportCategory" NOT NULL,
    "pageArea" "BugReportPageArea" NOT NULL,
    "description" TEXT NOT NULL,
    "appPath" TEXT,
    "userAgent" TEXT,
    "status" "BugReportStatus" NOT NULL DEFAULT 'OPEN',
    "assignedToUserId" TEXT,
    "adminNotes" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "resolvedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bug_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bug_report_attachments" (
    "id" TEXT NOT NULL,
    "bugReportId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "contentType" TEXT,
    "fileSizeBytes" INTEGER,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bug_report_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bug_reports_status_createdAt_idx" ON "bug_reports"("status", "createdAt");

-- CreateIndex
CREATE INDEX "bug_reports_category_status_idx" ON "bug_reports"("category", "status");

-- CreateIndex
CREATE INDEX "bug_reports_assignedToUserId_status_idx" ON "bug_reports"("assignedToUserId", "status");

-- CreateIndex
CREATE INDEX "bug_reports_reporterUserId_createdAt_idx" ON "bug_reports"("reporterUserId", "createdAt");

-- CreateIndex
CREATE INDEX "bug_report_attachments_bugReportId_idx" ON "bug_report_attachments"("bugReportId");

-- AddForeignKey
ALTER TABLE "bug_reports" ADD CONSTRAINT "bug_reports_reporterUserId_fkey" FOREIGN KEY ("reporterUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bug_reports" ADD CONSTRAINT "bug_reports_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bug_report_attachments" ADD CONSTRAINT "bug_report_attachments_bugReportId_fkey" FOREIGN KEY ("bugReportId") REFERENCES "bug_reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;
