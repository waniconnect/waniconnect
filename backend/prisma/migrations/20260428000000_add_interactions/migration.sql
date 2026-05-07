-- CreateEnum
CREATE TYPE "InteractionType" AS ENUM ('LIKE', 'SHORTLIST');

-- CreateTable
CREATE TABLE "profile_interactions" (
    "id" TEXT NOT NULL,
    "actorUserId" TEXT NOT NULL,
    "targetProfileId" TEXT NOT NULL,
    "type" "InteractionType" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "profile_interactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "profile_interactions_actorUserId_targetProfileId_type_key" ON "profile_interactions"("actorUserId", "targetProfileId", "type");

-- CreateIndex
CREATE INDEX "profile_interactions_actorUserId_type_updatedAt_idx" ON "profile_interactions"("actorUserId", "type", "updatedAt");

-- CreateIndex
CREATE INDEX "profile_interactions_targetProfileId_type_idx" ON "profile_interactions"("targetProfileId", "type");

-- AddForeignKey
ALTER TABLE "profile_interactions" ADD CONSTRAINT "profile_interactions_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_interactions" ADD CONSTRAINT "profile_interactions_targetProfileId_fkey" FOREIGN KEY ("targetProfileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;