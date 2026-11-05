-- Additive: Discover glances for photo hard-block (independent of profile_visits / aadhaar).
CREATE TABLE IF NOT EXISTS "photo_browse_glances" (
    "id" TEXT NOT NULL,
    "viewer_user_id" TEXT NOT NULL,
    "target_profile_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "photo_browse_glances_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "photo_browse_glances_viewer_user_id_target_profile_id_key"
  ON "photo_browse_glances" ("viewer_user_id", "target_profile_id");

CREATE INDEX IF NOT EXISTS "photo_browse_glances_viewer_user_id_created_at_idx"
  ON "photo_browse_glances" ("viewer_user_id", "created_at");

DO $$ BEGIN
  ALTER TABLE "photo_browse_glances"
    ADD CONSTRAINT "photo_browse_glances_viewer_user_id_fkey"
    FOREIGN KEY ("viewer_user_id") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "photo_browse_glances"
    ADD CONSTRAINT "photo_browse_glances_target_profile_id_fkey"
    FOREIGN KEY ("target_profile_id") REFERENCES "profiles"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
