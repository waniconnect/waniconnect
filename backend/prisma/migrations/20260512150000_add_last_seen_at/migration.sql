-- Add lastSeenAt field to track user activity for "Show Last Seen" feature
ALTER TABLE "users" ADD COLUMN "lastSeenAt" TIMESTAMP(3);
