-- Add private admin notes field to users (additive only, never drops data)
ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "adminNotes" TEXT;
