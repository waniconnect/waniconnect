-- Drop complexion: product decision to stop collecting/filtering by skin tone.
ALTER TABLE "profiles" DROP COLUMN IF EXISTS "complexion";
