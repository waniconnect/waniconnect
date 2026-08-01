-- Nuclear family: whether candidate lives with parents (shown as pill beside Nuclear).
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "livesWithParents" BOOLEAN;
