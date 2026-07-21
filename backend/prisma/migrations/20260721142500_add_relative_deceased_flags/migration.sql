ALTER TABLE "profiles"
ADD COLUMN "fatherIsDeceased" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "motherIsDeceased" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "profile_siblings"
ADD COLUMN "isDeceased" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "spouseIsDeceased" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "filIsDeceased" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "profile_relatives"
ADD COLUMN "isDeceased" BOOLEAN NOT NULL DEFAULT false;
