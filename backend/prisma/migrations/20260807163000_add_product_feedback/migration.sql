-- CreateEnum
CREATE TYPE "FeedbackCategory" AS ENUM (
  'FEATURE_REQUEST',
  'UX_CONFUSING',
  'MATCHING_QUALITY',
  'KUNDALI',
  'CHAT_EXPERIENCE',
  'PRIVACY_TRUST',
  'FAMILY_FLOW',
  'ONBOARDING',
  'PRICING_VALUE',
  'PRAISE',
  'OTHER'
);

-- CreateEnum
CREATE TYPE "FeedbackStatus" AS ENUM (
  'OPEN',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED'
);

-- AlterEnum
ALTER TYPE "AdminAuditEntityType" ADD VALUE 'PRODUCT_FEEDBACK';

-- CreateTable
CREATE TABLE "product_feedback" (
    "id" TEXT NOT NULL,
    "reporterUserId" TEXT NOT NULL,
    "reporterEmail" TEXT,
    "rating" INTEGER NOT NULL,
    "category" "FeedbackCategory" NOT NULL,
    "whatWorksWell" TEXT,
    "suggestions" TEXT NOT NULL,
    "featureWish" TEXT,
    "wouldRecommend" BOOLEAN,
    "contactOk" BOOLEAN NOT NULL DEFAULT true,
    "appPath" TEXT,
    "userAgent" TEXT,
    "status" "FeedbackStatus" NOT NULL DEFAULT 'OPEN',
    "assignedToUserId" TEXT,
    "adminNotes" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "resolvedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "product_feedback_status_createdAt_idx" ON "product_feedback"("status", "createdAt");

-- CreateIndex
CREATE INDEX "product_feedback_category_status_idx" ON "product_feedback"("category", "status");

-- CreateIndex
CREATE INDEX "product_feedback_rating_createdAt_idx" ON "product_feedback"("rating", "createdAt");

-- CreateIndex
CREATE INDEX "product_feedback_assignedToUserId_status_idx" ON "product_feedback"("assignedToUserId", "status");

-- CreateIndex
CREATE INDEX "product_feedback_reporterUserId_createdAt_idx" ON "product_feedback"("reporterUserId", "createdAt");

-- AddForeignKey
ALTER TABLE "product_feedback" ADD CONSTRAINT "product_feedback_reporterUserId_fkey" FOREIGN KEY ("reporterUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_feedback" ADD CONSTRAINT "product_feedback_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
