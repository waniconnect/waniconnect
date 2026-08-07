#!/usr/bin/env bash
# Safe redeploy: extract code, preserve envs, rebuild stacks, apply additive migrations.
# NEVER uses: docker compose down -v, volume rm, prisma migrate reset, drop database.
set -euo pipefail
cd /opt/waniconnect

cp -a infra/.env.staging /tmp/.env.staging.bak
cp -a infra/.env.prod /tmp/.env.prod.bak
cp -a infra/edge/nginx.conf /tmp/edge-nginx.conf.bak 2>/dev/null || true

tar xzf /tmp/wani-deploy.tgz

cp -a /tmp/.env.staging.bak infra/.env.staging
cp -a /tmp/.env.prod.bak infra/.env.prod
if [ -f /tmp/edge-nginx.conf.bak ]; then
  cp -a /tmp/edge-nginx.conf.bak infra/edge/nginx.conf
fi

# Fix Windows CRLF if present on helper scripts
sed -i 's/\r$//' infra/_ensure-locations.sh 2>/dev/null || true

STG_USERS_BEFORE=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
PROD_USERS_BEFORE=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
STG_PROFILES_BEFORE=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
PROD_PROFILES_BEFORE=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
echo "BEFORE stg_users=$STG_USERS_BEFORE prod_users=$PROD_USERS_BEFORE stg_profiles=$STG_PROFILES_BEFORE prod_profiles=$PROD_PROFILES_BEFORE"

cd /opt/waniconnect/infra
echo "==> Rebuild STAGING (no volume wipe)"
docker compose -f docker-compose.staging.yml --env-file .env.staging up -d --build

echo "==> Additive migrate STAGING (prisma migrate deploy — no reset)"
docker compose -f docker-compose.staging.yml --env-file .env.staging exec -T backend npx prisma migrate deploy

echo "==> Rebuild PROD (no volume wipe)"
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build

echo "==> Additive migrate PROD (prisma migrate deploy — no reset)"
docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T backend npx prisma migrate deploy

bash _ensure-locations.sh docker-compose.staging.yml .env.staging staging || echo "locations staging warn"
bash _ensure-locations.sh docker-compose.prod.yml .env.prod prod || echo "locations prod warn"

STG_USERS_AFTER=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
PROD_USERS_AFTER=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
STG_PROFILES_AFTER=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
PROD_PROFILES_AFTER=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
echo "AFTER stg_users=$STG_USERS_AFTER prod_users=$PROD_USERS_AFTER stg_profiles=$STG_PROFILES_AFTER prod_profiles=$PROD_PROFILES_AFTER"

test "$STG_USERS_BEFORE" = "$STG_USERS_AFTER"
test "$PROD_USERS_BEFORE" = "$PROD_USERS_AFTER"
test "$STG_PROFILES_BEFORE" = "$STG_PROFILES_AFTER"
test "$PROD_PROFILES_BEFORE" = "$PROD_PROFILES_AFTER"
echo COUNTS_UNCHANGED_OK

curl -s --max-time 10 http://127.0.0.1:8081/health; echo
curl -s --max-time 10 http://127.0.0.1:8080/health; echo

docker ps --format '{{.Names}} {{.Status}}' | sort
echo DEPLOY_SAFE_DONE
