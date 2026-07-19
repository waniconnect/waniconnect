-- Set defaults for the community-specific signup experience.
-- Existing profile values and legacy Kundali fields are intentionally preserved.
ALTER TABLE "profiles"
  ALTER COLUMN "community" SET DEFAULT 'Ladshakhiya Wani',
  ALTER COLUMN "motherTongue" SET DEFAULT 'Marathi';
