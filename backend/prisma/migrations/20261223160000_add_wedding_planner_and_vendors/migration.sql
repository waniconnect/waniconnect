-- Additive wedding planner + vendor marketplace. Idempotent for prod db push / migrate.

DO $$ BEGIN
  ALTER TYPE "Role" ADD VALUE 'VENDOR';
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TYPE "NotificationType" ADD VALUE 'VENDOR_ENQUIRY';
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TYPE "NotificationType" ADD VALUE 'VENDOR_ENQUIRY_REPLY';
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TYPE "NotificationType" ADD VALUE 'VENDOR_LISTING_REVIEW';
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "WeddingSide" AS ENUM ('GROOM', 'BRIDE');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "WeddingItemKind" AS ENUM ('SAMAGRI', 'TASK', 'STANDARD');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "VendorListingStatus" AS ENUM ('DRAFT', 'PENDING', 'LIVE', 'REJECTED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "VendorEnquiryStatus" AS ENUM ('OPEN', 'REPLIED', 'CLOSED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "wedding_plans" (
  "id" TEXT NOT NULL,
  "profileId" TEXT NOT NULL,
  "ownerUserId" TEXT NOT NULL,
  "side" "WeddingSide" NOT NULL,
  "weddingDate" TIMESTAMP(3),
  "city" TEXT,
  "budgetTotal" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "wedding_plans_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "wedding_plans_profileId_key" ON "wedding_plans"("profileId");
CREATE INDEX IF NOT EXISTS "wedding_plans_ownerUserId_idx" ON "wedding_plans"("ownerUserId");

CREATE TABLE IF NOT EXISTS "wedding_programs" (
  "id" TEXT NOT NULL,
  "planId" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL,
  "eventDate" TIMESTAMP(3),
  "eventTime" TEXT,
  "venue" TEXT,
  "hostLabel" TEXT,
  "notes" TEXT,
  "skipped" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "wedding_programs_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "wedding_programs" ADD COLUMN IF NOT EXISTS "skipped" BOOLEAN NOT NULL DEFAULT false;
CREATE UNIQUE INDEX IF NOT EXISTS "wedding_programs_planId_key_key" ON "wedding_programs"("planId", "key");
CREATE INDEX IF NOT EXISTS "wedding_programs_planId_sortOrder_idx" ON "wedding_programs"("planId", "sortOrder");

CREATE TABLE IF NOT EXISTS "wedding_checklist_items" (
  "id" TEXT NOT NULL,
  "planId" TEXT NOT NULL,
  "programId" TEXT,
  "kind" "WeddingItemKind" NOT NULL,
  "titleEn" TEXT NOT NULL,
  "titleMr" TEXT NOT NULL,
  "quantity" TEXT,
  "done" BOOLEAN NOT NULL DEFAULT false,
  "hidden" BOOLEAN NOT NULL DEFAULT false,
  "isCustom" BOOLEAN NOT NULL DEFAULT false,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "wedding_checklist_items_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "wedding_checklist_items_planId_kind_idx" ON "wedding_checklist_items"("planId", "kind");
CREATE INDEX IF NOT EXISTS "wedding_checklist_items_programId_sortOrder_idx" ON "wedding_checklist_items"("programId", "sortOrder");

CREATE TABLE IF NOT EXISTS "wedding_guests" (
  "id" TEXT NOT NULL,
  "planId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "phone" TEXT,
  "groupLabel" TEXT,
  "attending" BOOLEAN NOT NULL DEFAULT true,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "wedding_guests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "wedding_guests_planId_idx" ON "wedding_guests"("planId");

CREATE TABLE IF NOT EXISTS "wedding_budget_items" (
  "id" TEXT NOT NULL,
  "planId" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "estimated" INTEGER NOT NULL DEFAULT 0,
  "actual" INTEGER NOT NULL DEFAULT 0,
  "paidBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "wedding_budget_items_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "wedding_budget_items_planId_idx" ON "wedding_budget_items"("planId");

CREATE TABLE IF NOT EXISTS "vendor_profiles" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "brandName" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "about" TEXT,
  "startingPrice" INTEGER,
  "contactPhone" TEXT,
  "status" "VendorListingStatus" NOT NULL DEFAULT 'DRAFT',
  "reviewNote" TEXT,
  "viewCount" INTEGER NOT NULL DEFAULT 0,
  "enquiryCount" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "vendor_profiles_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "vendor_profiles_userId_key" ON "vendor_profiles"("userId");
CREATE INDEX IF NOT EXISTS "vendor_profiles_status_category_city_idx" ON "vendor_profiles"("status", "category", "city");

CREATE TABLE IF NOT EXISTS "vendor_photos" (
  "id" TEXT NOT NULL,
  "vendorId" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "storageKey" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "vendor_photos_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "vendor_photos_vendorId_sortOrder_idx" ON "vendor_photos"("vendorId", "sortOrder");

CREATE TABLE IF NOT EXISTS "vendor_packages" (
  "id" TEXT NOT NULL,
  "vendorId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "price" INTEGER,
  "description" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "vendor_packages_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "vendor_packages_vendorId_idx" ON "vendor_packages"("vendorId");

CREATE TABLE IF NOT EXISTS "vendor_invites" (
  "id" TEXT NOT NULL,
  "token" TEXT NOT NULL,
  "createdByUserId" TEXT NOT NULL,
  "phone" TEXT,
  "category" TEXT,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "usedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "vendor_invites_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "vendor_invites_token_key" ON "vendor_invites"("token");
CREATE INDEX IF NOT EXISTS "vendor_invites_createdByUserId_idx" ON "vendor_invites"("createdByUserId");

CREATE TABLE IF NOT EXISTS "vendor_enquiries" (
  "id" TEXT NOT NULL,
  "vendorId" TEXT NOT NULL,
  "fromUserId" TEXT NOT NULL,
  "eventDate" TIMESTAMP(3),
  "city" TEXT,
  "guestCount" INTEGER,
  "message" TEXT NOT NULL,
  "status" "VendorEnquiryStatus" NOT NULL DEFAULT 'OPEN',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "vendor_enquiries_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "vendor_enquiries_vendorId_createdAt_idx" ON "vendor_enquiries"("vendorId", "createdAt");
CREATE INDEX IF NOT EXISTS "vendor_enquiries_fromUserId_createdAt_idx" ON "vendor_enquiries"("fromUserId", "createdAt");

CREATE TABLE IF NOT EXISTS "vendor_enquiry_messages" (
  "id" TEXT NOT NULL,
  "enquiryId" TEXT NOT NULL,
  "senderUserId" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "vendor_enquiry_messages_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "vendor_enquiry_messages_enquiryId_createdAt_idx" ON "vendor_enquiry_messages"("enquiryId", "createdAt");

CREATE TABLE IF NOT EXISTS "vendor_reviews" (
  "id" TEXT NOT NULL,
  "vendorId" TEXT NOT NULL,
  "fromUserId" TEXT NOT NULL,
  "enquiryId" TEXT,
  "rating" INTEGER NOT NULL,
  "body" TEXT,
  "reply" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "vendor_reviews_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "vendor_reviews_enquiryId_key" ON "vendor_reviews"("enquiryId");
CREATE INDEX IF NOT EXISTS "vendor_reviews_vendorId_createdAt_idx" ON "vendor_reviews"("vendorId", "createdAt");

CREATE TABLE IF NOT EXISTS "vendor_shortlists" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "vendorId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "vendor_shortlists_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "vendor_shortlists_userId_vendorId_key" ON "vendor_shortlists"("userId", "vendorId");

DO $$ BEGIN
  ALTER TABLE "wedding_plans" ADD CONSTRAINT "wedding_plans_profileId_fkey"
    FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "wedding_plans" ADD CONSTRAINT "wedding_plans_ownerUserId_fkey"
    FOREIGN KEY ("ownerUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "wedding_programs" ADD CONSTRAINT "wedding_programs_planId_fkey"
    FOREIGN KEY ("planId") REFERENCES "wedding_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "wedding_checklist_items" ADD CONSTRAINT "wedding_checklist_items_planId_fkey"
    FOREIGN KEY ("planId") REFERENCES "wedding_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "wedding_checklist_items" ADD CONSTRAINT "wedding_checklist_items_programId_fkey"
    FOREIGN KEY ("programId") REFERENCES "wedding_programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "wedding_guests" ADD CONSTRAINT "wedding_guests_planId_fkey"
    FOREIGN KEY ("planId") REFERENCES "wedding_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "wedding_budget_items" ADD CONSTRAINT "wedding_budget_items_planId_fkey"
    FOREIGN KEY ("planId") REFERENCES "wedding_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "vendor_profiles" ADD CONSTRAINT "vendor_profiles_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "vendor_photos" ADD CONSTRAINT "vendor_photos_vendorId_fkey"
    FOREIGN KEY ("vendorId") REFERENCES "vendor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "vendor_packages" ADD CONSTRAINT "vendor_packages_vendorId_fkey"
    FOREIGN KEY ("vendorId") REFERENCES "vendor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "vendor_invites" ADD CONSTRAINT "vendor_invites_createdByUserId_fkey"
    FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "vendor_enquiries" ADD CONSTRAINT "vendor_enquiries_vendorId_fkey"
    FOREIGN KEY ("vendorId") REFERENCES "vendor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "vendor_enquiries" ADD CONSTRAINT "vendor_enquiries_fromUserId_fkey"
    FOREIGN KEY ("fromUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "vendor_enquiry_messages" ADD CONSTRAINT "vendor_enquiry_messages_enquiryId_fkey"
    FOREIGN KEY ("enquiryId") REFERENCES "vendor_enquiries"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "vendor_enquiry_messages" ADD CONSTRAINT "vendor_enquiry_messages_senderUserId_fkey"
    FOREIGN KEY ("senderUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "vendor_reviews" ADD CONSTRAINT "vendor_reviews_vendorId_fkey"
    FOREIGN KEY ("vendorId") REFERENCES "vendor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "vendor_reviews" ADD CONSTRAINT "vendor_reviews_fromUserId_fkey"
    FOREIGN KEY ("fromUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "vendor_reviews" ADD CONSTRAINT "vendor_reviews_enquiryId_fkey"
    FOREIGN KEY ("enquiryId") REFERENCES "vendor_enquiries"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE "wedding_plans" ADD COLUMN IF NOT EXISTS "listsVersion" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "wedding_checklist_items" ADD COLUMN IF NOT EXISTS "sectionEn" TEXT;
ALTER TABLE "wedding_checklist_items" ADD COLUMN IF NOT EXISTS "sectionMr" TEXT;
