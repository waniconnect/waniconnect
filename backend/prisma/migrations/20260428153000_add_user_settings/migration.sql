-- Create enum for photo visibility preference
CREATE TYPE "PhotoVisibility" AS ENUM ('ALL', 'MATCHES', 'NONE');

-- Create user settings table
CREATE TABLE "user_settings" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false,
    "loginAlertsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "profileVisible" BOOLEAN NOT NULL DEFAULT true,
    "showOnlineStatus" BOOLEAN NOT NULL DEFAULT true,
    "showLastSeen" BOOLEAN NOT NULL DEFAULT false,
    "photoVisibility" "PhotoVisibility" NOT NULL DEFAULT 'MATCHES',
    "readReceipts" BOOLEAN NOT NULL DEFAULT true,
    "showDistance" BOOLEAN NOT NULL DEFAULT true,
    "notifMatches" BOOLEAN NOT NULL DEFAULT true,
    "notifMessages" BOOLEAN NOT NULL DEFAULT true,
    "notifProfileViews" BOOLEAN NOT NULL DEFAULT false,
    "notifInterests" BOOLEAN NOT NULL DEFAULT true,
    "notifEmailDigest" BOOLEAN NOT NULL DEFAULT true,
    "notifSounds" BOOLEAN NOT NULL DEFAULT true,
    "accountPaused" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_settings_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "user_settings_userId_key" ON "user_settings"("userId");

ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
