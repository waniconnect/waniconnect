-- Remove honorific / alias title columns. Deceased display uses isDeceased + "Late." prefix in app code.

ALTER TABLE "users" DROP COLUMN IF EXISTS "title";
ALTER TABLE "users" DROP COLUMN IF EXISTS "titleOther";

ALTER TABLE "profiles" DROP COLUMN IF EXISTS "candidateTitle";
ALTER TABLE "profiles" DROP COLUMN IF EXISTS "candidateTitleOther";
ALTER TABLE "profiles" DROP COLUMN IF EXISTS "fatherTitle";
ALTER TABLE "profiles" DROP COLUMN IF EXISTS "motherTitle";
ALTER TABLE "profiles" DROP COLUMN IF EXISTS "paternalGrandTitle";
ALTER TABLE "profiles" DROP COLUMN IF EXISTS "paternalGrandmotherTitle";
ALTER TABLE "profiles" DROP COLUMN IF EXISTS "maternalGrandTitle";
ALTER TABLE "profiles" DROP COLUMN IF EXISTS "maternalGrandmotherTitle";

ALTER TABLE "profile_siblings" DROP COLUMN IF EXISTS "title";
ALTER TABLE "profile_siblings" DROP COLUMN IF EXISTS "spouseTitle";
ALTER TABLE "profile_siblings" DROP COLUMN IF EXISTS "filTitle";

ALTER TABLE "profile_relatives" DROP COLUMN IF EXISTS "title";
