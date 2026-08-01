-- College / institute website domain + hosted logo (Logo.dev → S3), same pattern as employment company logos.
ALTER TABLE "profile_educations" ADD COLUMN IF NOT EXISTS "collegeDomain" TEXT;
ALTER TABLE "profile_educations" ADD COLUMN IF NOT EXISTS "collegeLogoUrl" TEXT;
