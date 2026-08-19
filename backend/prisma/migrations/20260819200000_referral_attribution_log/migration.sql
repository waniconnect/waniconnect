-- Additive migration: referral attribution audit trail (no data loss)

CREATE TYPE "ReferralAttributionSource" AS ENUM ('SIGNUP_REF', 'JOIN_LINK', 'CRM_MANUAL');
CREATE TYPE "ReferralAttributionEventType" AS ENUM ('SLUG_VALIDATED', 'SIGNUP_ATTRIBUTED');

ALTER TYPE "CommunityAuditAction" ADD VALUE 'REFERRAL_ATTRIBUTED';

CREATE TABLE "referral_attribution_logs" (
    "id" TEXT NOT NULL,
    "eventType" "ReferralAttributionEventType" NOT NULL,
    "referralSlug" TEXT,
    "communityManagerId" TEXT,
    "userId" TEXT,
    "source" "ReferralAttributionSource",
    "metadataJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "referral_attribution_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "referral_attribution_logs_communityManagerId_createdAt_idx" ON "referral_attribution_logs"("communityManagerId", "createdAt");
CREATE INDEX "referral_attribution_logs_userId_createdAt_idx" ON "referral_attribution_logs"("userId", "createdAt");
CREATE INDEX "referral_attribution_logs_referralSlug_createdAt_idx" ON "referral_attribution_logs"("referralSlug", "createdAt");
CREATE INDEX "referral_attribution_logs_eventType_createdAt_idx" ON "referral_attribution_logs"("eventType", "createdAt");

ALTER TABLE "referral_attribution_logs" ADD CONSTRAINT "referral_attribution_logs_communityManagerId_fkey" FOREIGN KEY ("communityManagerId") REFERENCES "community_managers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "referral_attribution_logs" ADD CONSTRAINT "referral_attribution_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
