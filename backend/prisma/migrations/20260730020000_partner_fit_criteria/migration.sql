-- Partner fit criteria for Profile Fit (stored preferences; separate from Discover session filters)
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "prefAgeMin" INTEGER;
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "prefAgeMax" INTEGER;
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "prefHeightMin" TEXT;
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "prefHeightMax" TEXT;
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "prefIncomeMinLpa" DOUBLE PRECISION;
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "prefMaritalStatuses" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "prefEducationLevels" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "prefLocations" TEXT[] DEFAULT ARRAY[]::TEXT[];
