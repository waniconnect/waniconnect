-- Additive photo variants for card/list thumbnails (safe; never drops data)
ALTER TABLE "profile_photos" ADD COLUMN IF NOT EXISTS "cardUrl" TEXT;
ALTER TABLE "profile_photos" ADD COLUMN IF NOT EXISTS "thumbUrl" TEXT;
ALTER TABLE "profile_photos" ADD COLUMN IF NOT EXISTS "cardStorageKey" TEXT;
ALTER TABLE "profile_photos" ADD COLUMN IF NOT EXISTS "thumbStorageKey" TEXT;
