-- Photo visibility: ALL | CANDIDATES (drop MATCHES / NONE semantics).
-- Primary photo is always served; CANDIDATES limits extra photos to candidate viewers.

CREATE TYPE "PhotoVisibility_new" AS ENUM ('ALL', 'CANDIDATES');

ALTER TABLE "user_settings" ALTER COLUMN "photoVisibility" DROP DEFAULT;

ALTER TABLE "user_settings"
  ALTER COLUMN "photoVisibility" TYPE "PhotoVisibility_new"
  USING (
    CASE
      WHEN "photoVisibility"::text = 'ALL' THEN 'ALL'::"PhotoVisibility_new"
      WHEN "photoVisibility"::text = 'NONE' THEN 'ALL'::"PhotoVisibility_new"
      ELSE 'CANDIDATES'::"PhotoVisibility_new"
    END
  );

ALTER TABLE "user_settings"
  ALTER COLUMN "photoVisibility" SET DEFAULT 'CANDIDATES'::"PhotoVisibility_new";

DROP TYPE "PhotoVisibility";

ALTER TYPE "PhotoVisibility_new" RENAME TO "PhotoVisibility";
