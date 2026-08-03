-- Allow other candidates to send one first message (with interest) before mutual interest.
ALTER TABLE "user_settings"
ADD COLUMN "allowDirectFirstMessage" BOOLEAN NOT NULL DEFAULT true;
