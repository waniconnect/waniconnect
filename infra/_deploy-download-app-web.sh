#!/usr/bin/env bash
# Safe frontend-only deploy for /download_app + Download App CTAs.
# NEVER: down -v, volume rm, migrate reset, drop database, truncate.
set -euo pipefail

echo "==> Safe deploy: extract code, preserve envs, rebuild WEB only (no DB touch)"
cd /opt/waniconnect
cp -a infra/.env.staging /tmp/.env.staging.bak
cp -a infra/.env.prod /tmp/.env.prod.bak
tar xzf /tmp/wani-deploy.tgz
cp -a /tmp/.env.staging.bak infra/.env.staging
cp -a /tmp/.env.prod.bak infra/.env.prod
test -f infra/.env.staging
test -f infra/.env.prod
test -f src/config/playStore.js
test -f docker/nginx-spa.conf
grep -q 'download_app' docker/nginx-spa.conf && echo DOWNLOAD_APP_NGINX_OK
grep -q 'download_app' src/app/routes.jsx && echo DOWNLOAD_APP_ROUTE_OK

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
for i in $(seq 1 40); do
  s=$(curl -s --max-time 3 http://127.0.0.1:8081/health || true)
  p=$(curl -s --max-time 3 http://127.0.0.1:8080/health || true)
  echo "try $i"
  echo "$s" | grep -q '"status":"ok"' && echo "$p" | grep -q '"status":"ok"' && break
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

echo "==> Verify /download_app redirects to Play Store"
for base in http://127.0.0.1:8080 http://127.0.0.1:8081; do
  loc=$(curl -sS -m 15 -o /dev/null -w '%{redirect_url}' "${base}/download_app")
  echo "$loc" | grep -q 'play.google.com/store/apps/details?id=com.waniconnect.app' || {
    echo "FAIL redirect on ${base}/download_app -> ${loc}"
    exit 1
  }
  echo "OK ${base}/download_app -> Play Store"
done

echo DEPLOY_OK
