-- Allow creators to finish signup without a password (set later in Settings).
ALTER TABLE "users" ALTER COLUMN "passwordHash" DROP NOT NULL;
