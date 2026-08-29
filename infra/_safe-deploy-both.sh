#!/usr/bin/env bash
# Safe redeploy staging + prod: preserve envs, rebuild app containers only, never wipe DB volumes.
set -euo pipefail
cd /opt/waniconnect

cp -a infra/.env.staging /tmp/.env.staging.bak
cp -a infra/.env.prod /tmp/.env.prod.bak
tar xzf /tmp/wani-deploy.tgz
cp -a /tmp/.env.staging.bak infra/.env.staging
cp -a /tmp/.env.prod.bak infra/.env.prod
sed -i 's/\r$//' infra/_set-firebase-fcm.sh 2>/dev/null || true
chmod +x infra/_set-firebase-fcm.sh 2>/dev/null || true

STG_USERS=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -t -A -c 'SELECT count(*) FROM users')
PROD_USERS=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -t -A -c 'SELECT count(*) FROM users')
echo "BEFORE stg_users=$STG_USERS prod_users=$PROD_USERS"

cd /opt/waniconnect/infra
echo "==> Rebuild STAGING (no volume wipe)"
docker compose -f docker-compose.staging.yml --env-file .env.staging up -d --build web backend nginx

echo "==> Rebuild PROD (no volume wipe)"
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build web backend nginx

echo "==> Recreate edge nginx"
cd /opt/waniconnect/infra/edge
docker compose up -d --force-recreate

echo "==> Additive native_push_tokens on prod (idempotent)"
docker exec -i waniconnect-prod-postgres-1 psql -U wani -d wani_connect -v ON_ERROR_STOP=0 <<'SQL'
CREATE TABLE IF NOT EXISTS "native_push_tokens" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "platform" TEXT NOT NULL DEFAULT 'android',
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "native_push_tokens_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "native_push_tokens_token_key" ON "native_push_tokens"("token");
CREATE INDEX IF NOT EXISTS "native_push_tokens_userId_idx" ON "native_push_tokens"("userId");
DO $$ BEGIN
  ALTER TABLE "native_push_tokens" ADD CONSTRAINT "native_push_tokens_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
SQL

STG_USERS_AFTER=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -t -A -c 'SELECT count(*) FROM users')
PROD_USERS_AFTER=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -t -A -c 'SELECT count(*) FROM users')
echo "AFTER stg_users=$STG_USERS_AFTER prod_users=$PROD_USERS_AFTER"

curl -sS -m 10 http://127.0.0.1:8081/health; echo
curl -sS -m 10 http://127.0.0.1:8080/health; echo
echo DEPLOY_OK
