-- AlterTable
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "currentLatitude" DECIMAL(9,6);
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "currentLongitude" DECIMAL(9,6);
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "workLatitude" DECIMAL(9,6);
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "workLongitude" DECIMAL(9,6);
