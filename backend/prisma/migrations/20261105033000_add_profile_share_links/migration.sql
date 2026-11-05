-- Additive: short expiring share links. Safe if runtime CREATE TABLE already ran.
CREATE TABLE IF NOT EXISTS "profile_share_links" (
    "code" VARCHAR(10) NOT NULL,
    "profile_id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "profile_share_links_pkey" PRIMARY KEY ("code")
);

CREATE INDEX IF NOT EXISTS "profile_share_links_expires_at_idx"
  ON "profile_share_links" ("expires_at");

-- Legacy runtime DDL used idx_profile_share_links_expires_at; keep both harmless.
CREATE INDEX IF NOT EXISTS "idx_profile_share_links_expires_at"
  ON "profile_share_links" ("expires_at");

DO $$ BEGIN
  ALTER TABLE "profile_share_links"
    ADD CONSTRAINT "profile_share_links_profile_id_fkey"
    FOREIGN KEY ("profile_id") REFERENCES "profiles"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
