#!/usr/bin/env bash
# Safe frontend-only deploy for /join_group (files already synced to /opt/waniconnect).
# NEVER: down -v, volume rm, migrate reset, drop database, truncate.
set -euo pipefail

cd /opt/waniconnect
sed -i 's/\r$//' docker/nginx-spa.conf || true
test -f infra/.env.staging
test -f infra/.env.prod
grep -q 'join_group' docker/nginx-spa.conf
grep -q 'join_group' src/app/routes.jsx

STG_U=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
PROD_U=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
STG_P=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
PROD_P=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
echo "BEFORE stg_users=$STG_U prod_users=$PROD_U stg_profiles=$STG_P prod_profiles=$PROD_P"

cd /opt/waniconnect/infra
echo "==> Rebuild STAGING web (postgres untouched)"
docker compose -f docker-compose.staging.yml --env-file .env.staging up -d --build web
echo "==> Rebuild PROD web (postgres untouched)"
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build web

echo "==> Wait for health"
for i in $(seq 1 50); do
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

echo "==> Verify /join_group redirects"
for base in http://127.0.0.1:8080 http://127.0.0.1:8081; do
  headers=$(curl -sS -m 15 -D - -o /dev/null "${base}/join_group")
  echo "$headers" | head -n 20
  echo "$headers" | grep -qi 'chat.whatsapp.com/ESEeNJZiWdJJsaaZvTmBQu' || {
    echo "FAIL redirect on ${base}/join_group"
    exit 1
  }
  echo "OK ${base}/join_group"
done

# Keep download_app working after nginx rebuild
echo "==> Verify /download_app still redirects"
for base in http://127.0.0.1:8080 http://127.0.0.1:8081; do
  headers=$(curl -sS -m 15 -D - -o /dev/null "${base}/download_app")
  echo "$headers" | grep -qi 'play.google.com/store/apps/details?id=com.waniconnect.app' || {
    echo "FAIL redirect on ${base}/download_app"
    exit 1
  }
  echo "OK ${base}/download_app"
done

echo DEPLOY_OK
