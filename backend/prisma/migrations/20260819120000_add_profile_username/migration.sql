-- Profile username (Discover handle) + global handle registry.
-- v1 writes UsernameHandleKind = PROFILE only. PERSON is reserved for later wedding members.

DO $$ BEGIN
  CREATE TYPE "UsernameHandleKind" AS ENUM ('PROFILE', 'PERSON');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "profiles"
  ADD COLUMN IF NOT EXISTS "username" TEXT,
  ADD COLUMN IF NOT EXISTS "usernameSearchable" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "usernameChangedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX IF NOT EXISTS "profiles_username_key" ON "profiles"("username");

CREATE TABLE IF NOT EXISTS "username_handles" (
    "username" TEXT NOT NULL,
    "kind" "UsernameHandleKind" NOT NULL,
    "profileId" TEXT,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "username_handles_pkey" PRIMARY KEY ("username")
);

CREATE UNIQUE INDEX IF NOT EXISTS "username_handles_profileId_key" ON "username_handles"("profileId");
CREATE UNIQUE INDEX IF NOT EXISTS "username_handles_userId_key" ON "username_handles"("userId");
CREATE INDEX IF NOT EXISTS "username_handles_kind_idx" ON "username_handles"("kind");

DO $$ BEGIN
  ALTER TABLE "username_handles"
    ADD CONSTRAINT "username_handles_profileId_fkey"
    FOREIGN KEY ("profileId") REFERENCES "profiles"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "username_handles"
    ADD CONSTRAINT "username_handles_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "username_handles"
    ADD CONSTRAINT "username_handles_kind_owner_check"
    CHECK (
      ("kind" = 'PROFILE' AND "profileId" IS NOT NULL AND "userId" IS NULL)
      OR ("kind" = 'PERSON' AND "userId" IS NOT NULL AND "profileId" IS NULL)
    );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
