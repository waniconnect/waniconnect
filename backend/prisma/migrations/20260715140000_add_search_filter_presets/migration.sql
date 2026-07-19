-- Additive only: named search filter presets per user (no data wipe).

CREATE TABLE IF NOT EXISTS "search_filter_presets" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "filters" JSONB NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "search_filter_presets_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "search_filter_presets_userId_fingerprint_key"
  ON "search_filter_presets"("userId", "fingerprint");

CREATE INDEX IF NOT EXISTS "search_filter_presets_userId_updatedAt_idx"
  ON "search_filter_presets"("userId", "updatedAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'search_filter_presets_userId_fkey'
  ) THEN
    ALTER TABLE "search_filter_presets"
      ADD CONSTRAINT "search_filter_presets_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "users"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
