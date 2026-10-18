#!/usr/bin/env bash
# Safe web+backend deploy for email verify UX / Zepto error handling.
# NEVER: down -v, volume rm, migrate reset, drop database, truncate.
set -euo pipefail

cd /opt/waniconnect
sed -i 's/\r$//' docker/nginx-spa.conf 2>/dev/null || true
test -f infra/.env.staging
test -f infra/.env.prod
test -f backend/src/email/email.service.ts
test -f src/app/editProfile/ContactUpdateCard.jsx
grep -q 'creditsExhausted' backend/src/email/email.service.ts
grep -q 'addEmail' src/locales/en.json

STG_U=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
PROD_U=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
STG_P=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
PROD_P=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
echo "BEFORE stg_users=$STG_U prod_users=$PROD_U stg_profiles=$STG_P prod_profiles=$PROD_P"

cd /opt/waniconnect/infra
echo "==> Rebuild STAGING web+backend (postgres untouched)"
docker compose -f docker-compose.staging.yml --env-file .env.staging up -d --build web backend
echo "==> Rebuild PROD web+backend (postgres untouched)"
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build web backend

echo "==> Wait for health"
for i in $(seq 1 60); do
  s=$(curl -s --max-time 3 http://127.0.0.1:8081/health || true)
  p=$(curl -s --max-time 3 http://127.0.0.1:8080/health || true)
  if echo "$s" | grep -q '"status":"ok"' && echo "$p" | grep -q '"status":"ok"'; then
    echo "HEALTH_OK try=$i"
    break
  fi
  echo "try $i waiting..."
  sleep 5
done

STG_U2=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
PROD_U2=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
STG_P2=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
PROD_P2=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
echo "AFTER stg_users=$STG_U2 prod_users=$PROD_U2 stg_profiles=$STG_P2 prod_profiles=$PROD_P2"

if [ "$STG_U" = "$STG_U2" ] && [ "$PROD_U" = "$PROD_U2" ] && [ "$STG_P" = "$STG_P2" ] && [ "$PROD_P" = "$PROD_P2" ]; then
  echo COUNTS_UNCHANGED_OK
else
  echo COUNTS_MISMATCH_FAIL
  exit 1
fi

echo DEPLOY_OK
