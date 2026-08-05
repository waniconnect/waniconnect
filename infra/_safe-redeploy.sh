#!/usr/bin/env bash
# Safe redeploy: extract code, preserve envs, rebuild stacks.
# NEVER uses: docker compose down -v, volume rm, prisma migrate reset, drop database.
set -euo pipefail
ROOT=/opt/waniconnect
cd "$ROOT"

echo "==> Backup env + edge nginx (secrets stay on VPS)"
cp -a infra/.env.staging /tmp/.env.staging.bak
cp -a infra/.env.prod /tmp/.env.prod.bak
cp -a infra/edge/nginx.conf /tmp/edge-nginx.conf.bak 2>/dev/null || true

echo "==> Extract /tmp/wani-deploy.tgz (code only)"
tar xzf /tmp/wani-deploy.tgz

echo "==> Restore secrets (never overwrite with archive empties)"
cp -a /tmp/.env.staging.bak infra/.env.staging
cp -a /tmp/.env.prod.bak infra/.env.prod
if [ -f /tmp/edge-nginx.conf.bak ]; then
  cp -a /tmp/edge-nginx.conf.bak infra/edge/nginx.conf
fi

test -f infra/.env.staging
test -f infra/.env.prod
grep -q "{ id: 3, key: 'family'" backend/src/biodata-import/biodata-import.service.ts && echo FAMILY_SECTION_OK

echo "==> Pre-deploy user counts"
bash /tmp/_count-users.sh | tee /tmp/counts-before.txt

echo "==> Rebuild STAGING (no volume wipe)"
cd "$ROOT/infra"
docker compose -f docker-compose.staging.yml --env-file .env.staging up -d --build

echo "==> Rebuild PROD (no volume wipe)"
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build

echo "==> Wait for health"
for i in $(seq 1 60); do
  s=$(curl -s --max-time 3 http://127.0.0.1:8081/health || true)
  p=$(curl -s --max-time 3 http://127.0.0.1:8080/health || true)
  echo "try $i staging=$s prod=$p"
  echo "$s" | grep -q '"status":"ok"' && echo "$p" | grep -q '"status":"ok"' && break
  sleep 5
done

echo "==> Post-deploy user counts (must match before)"
bash /tmp/_count-users.sh | tee /tmp/counts-after.txt
diff -u /tmp/counts-before.txt /tmp/counts-after.txt && echo COUNTS_UNCHANGED_OK

echo "==> Ensure locations catalog (skip-if-ready; no wipe on healthy geo_*)"
sed -i 's/\r$//' _ensure-locations.sh 2>/dev/null || true
bash _ensure-locations.sh docker-compose.staging.yml .env.staging staging
bash _ensure-locations.sh docker-compose.prod.yml .env.prod prod

echo "DEPLOY_CORE_DONE"
