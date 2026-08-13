#!/usr/bin/env bash
# Safe recovery after partial feedback migration on staging + additive-only apply on prod.
# NEVER: down -v, volume rm, migrate reset, drop database, truncate users.
set -euo pipefail
cd /opt/waniconnect/infra

echo "==> STAGING users/profiles before"
STG_U=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
STG_P=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
echo "stg_users=$STG_U stg_profiles=$STG_P"

echo "==> STAGING: mark failed feedback migration as applied (objects already exist)"
docker compose -f docker-compose.staging.yml --env-file .env.staging exec -T backend \
  npx prisma migrate resolve --applied 20260807163000_add_product_feedback

echo "==> STAGING: confirm migrate status clean"
docker compose -f docker-compose.staging.yml --env-file .env.staging exec -T backend \
  npx prisma migrate status || true

echo "==> PROD users/profiles before"
PROD_U=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
PROD_P=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
echo "prod_users=$PROD_U prod_profiles=$PROD_P"

echo "==> PROD: rebuild app only (no migrate deploy — no _prisma_migrations baseline)"
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build

echo "==> PROD: apply ONLY additive product_feedback SQL (idempotent)"
docker exec -i waniconnect-prod-postgres-1 psql -U wani -d wani_connect -v ON_ERROR_STOP=1 <<'SQL'
DO $$ BEGIN
  CREATE TYPE "FeedbackCategory" AS ENUM (
    'FEATURE_REQUEST','UX_CONFUSING','MATCHING_QUALITY','KUNDALI','CHAT_EXPERIENCE',
    'PRIVACY_TRUST','FAMILY_FLOW','ONBOARDING','PRICING_VALUE','PRAISE','OTHER'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "FeedbackStatus" AS ENUM ('OPEN','IN_PROGRESS','RESOLVED','CLOSED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TYPE "AdminAuditEntityType" ADD VALUE IF NOT EXISTS 'PRODUCT_FEEDBACK';

CREATE TABLE IF NOT EXISTS "product_feedback" (
    "id" TEXT NOT NULL,
    "reporterUserId" TEXT NOT NULL,
    "reporterEmail" TEXT,
    "rating" INTEGER NOT NULL,
    "category" "FeedbackCategory" NOT NULL,
    "whatWorksWell" TEXT,
    "suggestions" TEXT NOT NULL,
    "featureWish" TEXT,
    "wouldRecommend" BOOLEAN,
    "contactOk" BOOLEAN NOT NULL DEFAULT true,
    "appPath" TEXT,
    "userAgent" TEXT,
    "status" "FeedbackStatus" NOT NULL DEFAULT 'OPEN',
    "assignedToUserId" TEXT,
    "adminNotes" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "resolvedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "product_feedback_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "product_feedback_status_createdAt_idx" ON "product_feedback"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "product_feedback_category_status_idx" ON "product_feedback"("category", "status");
CREATE INDEX IF NOT EXISTS "product_feedback_rating_createdAt_idx" ON "product_feedback"("rating", "createdAt");
CREATE INDEX IF NOT EXISTS "product_feedback_assignedToUserId_status_idx" ON "product_feedback"("assignedToUserId", "status");
CREATE INDEX IF NOT EXISTS "product_feedback_reporterUserId_createdAt_idx" ON "product_feedback"("reporterUserId", "createdAt");

DO $$ BEGIN
  ALTER TABLE "product_feedback"
    ADD CONSTRAINT "product_feedback_reporterUserId_fkey"
    FOREIGN KEY ("reporterUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "product_feedback"
    ADD CONSTRAINT "product_feedback_assignedToUserId_fkey"
    FOREIGN KEY ("assignedToUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
SQL

echo "==> AFTER counts (must match before)"
STG_U2=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
STG_P2=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
PROD_U2=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
PROD_P2=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
echo "AFTER stg_users=$STG_U2 stg_profiles=$STG_P2 prod_users=$PROD_U2 prod_profiles=$PROD_P2"
test "$STG_U" = "$STG_U2"
test "$STG_P" = "$STG_P2"
test "$PROD_U" = "$PROD_U2"
test "$PROD_P" = "$PROD_P2"
echo COUNTS_UNCHANGED_OK

curl -s --max-time 10 http://127.0.0.1:8081/health; echo
curl -s --max-time 10 http://127.0.0.1:8080/health; echo
docker exec waniconnect-prod-backend-1 sh -c 'grep -l createProductFeedback /app/dist/reports/*.js | head -1'
docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT to_regclass('public.product_feedback')"
echo RECOVERY_DONE
