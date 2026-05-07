-- CreateEnum
CREATE TYPE "SiblingType" AS ENUM ('BROTHER', 'SISTER');

-- CreateEnum
CREATE TYPE "RelativeCategory" AS ENUM ('KAKA', 'MAMA', 'FUVA', 'MAVSA', 'CUSTOM');

-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "about" TEXT,
ADD COLUMN     "annualIncome" TEXT,
ADD COLUMN     "birthName" TEXT,
ADD COLUMN     "birthPlace" TEXT,
ADD COLUMN     "birthTime" TEXT,
ADD COLUMN     "bloodGroup" TEXT,
ADD COLUMN     "community" TEXT,
ADD COLUMN     "complexion" TEXT,
ADD COLUMN     "currentCity" TEXT,
ADD COLUMN     "diet" TEXT,
ADD COLUMN     "disability" TEXT,
ADD COLUMN     "disabilityOther" TEXT,
ADD COLUMN     "drinking" TEXT,
ADD COLUMN     "employmentStatus" TEXT,
ADD COLUMN     "exercise" TEXT,
ADD COLUMN     "expectations" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "expectationsOther" TEXT,
ADD COLUMN     "expectedYear" TEXT,
ADD COLUMN     "familyType" TEXT,
ADD COLUMN     "fatherCity" TEXT,
ADD COLUMN     "fatherMobile" TEXT,
ADD COLUMN     "fatherName" TEXT,
ADD COLUMN     "fatherOccupation" TEXT,
ADD COLUMN     "fatherTitle" TEXT,
ADD COLUMN     "favCuisine" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "favCuisineOther" TEXT,
ADD COLUMN     "favMovies" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "favMoviesOther" TEXT,
ADD COLUMN     "favMusic" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "favMusicOther" TEXT,
ADD COLUMN     "favSports" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "favSportsOther" TEXT,
ADD COLUMN     "favTravel" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "favTravelOther" TEXT,
ADD COLUMN     "gotra" TEXT,
ADD COLUMN     "gotraOther" TEXT,
ADD COLUMN     "height" TEXT,
ADD COLUMN     "hobbies" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "kuldevi" TEXT,
ADD COLUMN     "kundaliAvailable" TEXT,
ADD COLUMN     "languagesKnown" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "languagesKnownOther" TEXT,
ADD COLUMN     "leaveDays" TEXT,
ADD COLUMN     "leaveDaysCustom" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "manglik" TEXT,
ADD COLUMN     "maritalStatus" TEXT,
ADD COLUMN     "maternalGrandCity" TEXT,
ADD COLUMN     "maternalGrandMobile" TEXT,
ADD COLUMN     "maternalGrandName" TEXT,
ADD COLUMN     "maternalGrandOccupation" TEXT,
ADD COLUMN     "maternalGrandTitle" TEXT,
ADD COLUMN     "motherCity" TEXT,
ADD COLUMN     "motherMobile" TEXT,
ADD COLUMN     "motherName" TEXT,
ADD COLUMN     "motherOccupation" TEXT,
ADD COLUMN     "motherTitle" TEXT,
ADD COLUMN     "motherTongue" TEXT,
ADD COLUMN     "motherTongueOther" TEXT,
ADD COLUMN     "nakshatra" TEXT,
ADD COLUMN     "nativePlace" TEXT,
ADD COLUMN     "notWorkingReason" TEXT,
ADD COLUMN     "occupation" TEXT,
ADD COLUMN     "paternalGrandCity" TEXT,
ADD COLUMN     "paternalGrandMobile" TEXT,
ADD COLUMN     "paternalGrandName" TEXT,
ADD COLUMN     "paternalGrandOccupation" TEXT,
ADD COLUMN     "paternalGrandTitle" TEXT,
ADD COLUMN     "rashi" TEXT,
ADD COLUMN     "religiousPractice" TEXT,
ADD COLUMN     "smoking" TEXT,
ADD COLUMN     "studentCourse" TEXT,
ADD COLUMN     "workCity" TEXT,
ADD COLUMN     "workType" TEXT;

-- CreateTable
CREATE TABLE "profile_photos" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "storageKey" TEXT,
    "url" TEXT,
    "caption" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "profile_photos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_educations" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "level" TEXT,
    "levelOther" TEXT,
    "degreeType" TEXT,
    "degreeTypeOther" TEXT,
    "fieldOfStudy" TEXT,
    "collegeName" TEXT,
    "universityName" TEXT,
    "collegeCity" TEXT,
    "cgpa" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "profile_educations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_employments" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "designation" TEXT,
    "employerType" TEXT,
    "companyName" TEXT,
    "companyAddress" TEXT,
    "annualIncome" TEXT,
    "workCity" TEXT,
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "profile_employments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_businesses" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "businessName" TEXT,
    "businessAddress" TEXT,
    "businessType" TEXT,
    "businessNature" TEXT,
    "annualTurnover" TEXT,
    "employeeCount" TEXT,
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "profile_businesses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_income_sources" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "source" TEXT,
    "sourceOther" TEXT,
    "amount" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "profile_income_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_siblings" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "type" "SiblingType" NOT NULL DEFAULT 'BROTHER',
    "title" TEXT,
    "name" TEXT,
    "occupation" TEXT,
    "city" TEXT,
    "education" TEXT,
    "mobile" TEXT,
    "isMarried" BOOLEAN NOT NULL DEFAULT false,
    "spouseTitle" TEXT,
    "spouseName" TEXT,
    "spouseOccupation" TEXT,
    "spouseCity" TEXT,
    "spouseEducation" TEXT,
    "spouseMobile" TEXT,
    "filTitle" TEXT,
    "filName" TEXT,
    "filOccupation" TEXT,
    "filCity" TEXT,
    "filMobile" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "profile_siblings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_relatives" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "category" "RelativeCategory" NOT NULL,
    "customRelation" TEXT,
    "title" TEXT,
    "name" TEXT,
    "occupation" TEXT,
    "city" TEXT,
    "mobile" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "profile_relatives_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_addresses" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "label" TEXT,
    "line1" TEXT,
    "city" TEXT,
    "state" TEXT,
    "pincode" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "profile_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "profile_photos_profileId_sortOrder_idx" ON "profile_photos"("profileId", "sortOrder");

-- CreateIndex
CREATE INDEX "profile_educations_profileId_sortOrder_idx" ON "profile_educations"("profileId", "sortOrder");

-- CreateIndex
CREATE INDEX "profile_employments_profileId_sortOrder_idx" ON "profile_employments"("profileId", "sortOrder");

-- CreateIndex
CREATE INDEX "profile_businesses_profileId_sortOrder_idx" ON "profile_businesses"("profileId", "sortOrder");

-- CreateIndex
CREATE INDEX "profile_income_sources_profileId_sortOrder_idx" ON "profile_income_sources"("profileId", "sortOrder");

-- CreateIndex
CREATE INDEX "profile_siblings_profileId_sortOrder_idx" ON "profile_siblings"("profileId", "sortOrder");

-- CreateIndex
CREATE INDEX "profile_relatives_profileId_category_sortOrder_idx" ON "profile_relatives"("profileId", "category", "sortOrder");

-- CreateIndex
CREATE INDEX "profile_addresses_profileId_sortOrder_idx" ON "profile_addresses"("profileId", "sortOrder");

-- CreateIndex
CREATE INDEX "profiles_createdByUserId_idx" ON "profiles"("createdByUserId");

-- AddForeignKey
ALTER TABLE "profile_photos" ADD CONSTRAINT "profile_photos_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_educations" ADD CONSTRAINT "profile_educations_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_employments" ADD CONSTRAINT "profile_employments_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_businesses" ADD CONSTRAINT "profile_businesses_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_income_sources" ADD CONSTRAINT "profile_income_sources_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_siblings" ADD CONSTRAINT "profile_siblings_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_relatives" ADD CONSTRAINT "profile_relatives_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_addresses" ADD CONSTRAINT "profile_addresses_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
