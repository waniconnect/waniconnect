-- Adds phoneCountryCode to users table (required by AuthService and Prisma schema).
-- This repo's Prisma schema expects `users.phoneCountryCode` to exist.

ALTER TABLE "users"
ADD COLUMN IF NOT EXISTS "phoneCountryCode" TEXT DEFAULT '91';

-- Backfill existing rows so auth logic has a value.
UPDATE "users"
SET "phoneCountryCode" = '91'
WHERE "phoneCountryCode" IS NULL;

