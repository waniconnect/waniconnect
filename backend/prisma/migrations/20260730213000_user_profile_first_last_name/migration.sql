-- Add first/last name columns without dropping existing data.
-- Backfill from fullName / candidateFullName (first token → firstName, remainder → lastName).

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "firstName" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "lastName" TEXT;

ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "candidateFirstName" TEXT;
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "candidateLastName" TEXT;

UPDATE "users"
SET
  "firstName" = CASE
    WHEN "fullName" IS NULL OR btrim("fullName") = '' THEN NULL
    WHEN position(' ' IN btrim("fullName")) = 0 THEN btrim("fullName")
    ELSE split_part(btrim("fullName"), ' ', 1)
  END,
  "lastName" = CASE
    WHEN "fullName" IS NULL OR btrim("fullName") = '' THEN NULL
    WHEN position(' ' IN btrim("fullName")) = 0 THEN NULL
    ELSE NULLIF(btrim(substring(btrim("fullName") FROM position(' ' IN btrim("fullName")) + 1)), '')
  END
WHERE "firstName" IS NULL AND "fullName" IS NOT NULL;

UPDATE "profiles"
SET
  "candidateFirstName" = CASE
    WHEN btrim("candidateFullName") = '' THEN NULL
    WHEN position(' ' IN btrim("candidateFullName")) = 0 THEN btrim("candidateFullName")
    ELSE split_part(btrim("candidateFullName"), ' ', 1)
  END,
  "candidateLastName" = CASE
    WHEN btrim("candidateFullName") = '' THEN NULL
    WHEN position(' ' IN btrim("candidateFullName")) = 0 THEN NULL
    ELSE NULLIF(btrim(substring(btrim("candidateFullName") FROM position(' ' IN btrim("candidateFullName")) + 1)), '')
  END
WHERE "candidateFirstName" IS NULL AND "candidateFullName" IS NOT NULL;
