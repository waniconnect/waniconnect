-- Phase 4: community CRM manual referral + history timeline enums (additive only)

ALTER TYPE "CommunityAuditAction" ADD VALUE IF NOT EXISTS 'REFERRAL_MANUAL_ADD';

ALTER TYPE "ReferralAttributionEventType" ADD VALUE IF NOT EXISTS 'CRM_MANUAL_ADD';
