#!/usr/bin/env bash
# Patch Node.js to 22.23.4 (Oct 2026 security release). Rebuild backend+web only.
# NEVER: down -v, volume rm, migrate reset, drop database, truncate.
set -euo pipefail

echo "==> Safe Node 22.23.4 deploy: extract, preserve envs, rebuild backend+web, recreate nginx"
cd /opt/waniconnect
cp -a infra/.env.staging /tmp/.env.staging.bak
cp -a infra/.env.prod /tmp/.env.prod.bak
tar xzf /tmp/wani-deploy.tgz
cp -a /tmp/.env.staging.bak infra/.env.staging
cp -a /tmp/.env.prod.bak infra/.env.prod
test -f infra/.env.staging
test -f infra/.env.prod
grep -q 'node:22.23.4-alpine' Dockerfile
grep -q 'node:22.23.4-alpine' backend/Dockerfile
echo NODE_PIN_SOURCES_OK

count() {
  docker exec "$1" psql -U wani -d "$2" -tAc "SELECT count(*) FROM $3" | tr -d '[:space:]'
}

STG_U=$(count waniconnect-staging-postgres-1 wani_connect_staging users)
PROD_U=$(count waniconnect-prod-postgres-1 wani_connect users)
STG_P=$(count waniconnect-staging-postgres-1 wani_connect_staging profiles)
PROD_P=$(count waniconnect-prod-postgres-1 wani_connect profiles)
echo "BEFORE stg_users=$STG_U prod_users=$PROD_U stg_profiles=$STG_P prod_profiles=$PROD_P"

echo "==> Pull patched Node base image"
docker pull node:22.23.4-alpine

cd /opt/waniconnect/infra
echo "==> Rebuild STAGING backend + web (postgres service/image unchanged; no down -v)"
docker compose -f docker-compose.staging.yml --env-file .env.staging up -d --build backend web
echo "==> Rebuild PROD backend + web (postgres service/image unchanged; no down -v)"
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build backend web

echo "==> Recreate nginx so upstream DNS is fresh (avoids 502)"
docker compose -f docker-compose.staging.yml --env-file .env.staging up -d --force-recreate --no-deps nginx
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --force-recreate --no-deps nginx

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

curl -sS -m 8 -o /dev/null -w 'local8080_root:%{http_code}\n' http://127.0.0.1:8080/
curl -sS -m 8 -o /dev/null -w 'local8081_root:%{http_code}\n' http://127.0.0.1:8081/

echo "==> Verify Node runtime versions"
STG_NODE=$(docker exec waniconnect-staging-backend-1 node -v | tr -d '[:space:]')
PROD_NODE=$(docker exec waniconnect-prod-backend-1 node -v | tr -d '[:space:]')
echo "staging_backend=$STG_NODE prod_backend=$PROD_NODE"
if [ "$STG_NODE" != "v22.23.4" ] || [ "$PROD_NODE" != "v22.23.4" ]; then
  echo "FAIL expected v22.23.4"
  exit 1
fi
echo NODE_PATCH_OK

STG_U2=$(count waniconnect-staging-postgres-1 wani_connect_staging users)
PROD_U2=$(count waniconnect-prod-postgres-1 wani_connect users)
STG_P2=$(count waniconnect-staging-postgres-1 wani_connect_staging profiles)
PROD_P2=$(count waniconnect-prod-postgres-1 wani_connect profiles)
echo "AFTER stg_users=$STG_U2 prod_users=$PROD_U2 stg_profiles=$STG_P2 prod_profiles=$PROD_P2"

if [ "$STG_U" = "$STG_U2" ] && [ "$PROD_U" = "$PROD_U2" ] && [ "$STG_P" = "$STG_P2" ] && [ "$PROD_P" = "$PROD_P2" ]; then
  echo COUNTS_UNCHANGED_OK
else
  echo COUNTS_MISMATCH_FAIL
  exit 1
fi

echo DEPLOY_OK
