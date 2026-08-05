#!/usr/bin/env bash
# One-shot: pull main, rebuild staging+prod, ensure geo catalog (skip-if-ready), upsert admins.
# Run on the VPS from Hostinger browser terminal / SSH:
#   bash /opt/waniconnect/infra/redeploy-staging-prod.sh
# Set FORCE_LOCATIONS_IMPORT=1 only when you intentionally want a full GeoNames wipe+reimport.
set -euo pipefail

ROOT="${ROOT:-/opt/waniconnect}"
cd "$ROOT"

echo "==> git pull"
git fetch origin main
git checkout main
git pull --ff-only origin main
echo "HEAD=$(git rev-parse --short HEAD)"

cd "$ROOT/infra"

sed -i 's/\r$//' _ensure-locations.sh 2>/dev/null || true

if [[ -f .env.staging ]]; then
  echo "==> rebuild staging"
  docker compose -f docker-compose.staging.yml --env-file .env.staging up -d --build
  # Skip-if-ready: no wipe when geo_* already healthy (set FORCE_LOCATIONS_IMPORT=1 to rebuild).
  bash _ensure-locations.sh docker-compose.staging.yml .env.staging staging
  if [[ -n "${ADMIN_EMAIL_STAGING:-}" && -n "${ADMIN_PASSWORD_STAGING:-}" ]]; then
    echo "==> upsert staging admin"
    docker compose -f docker-compose.staging.yml --env-file .env.staging exec -T \
      -e "ADMIN_EMAIL=${ADMIN_EMAIL_STAGING}" \
      -e "ADMIN_PASSWORD=${ADMIN_PASSWORD_STAGING}" \
      backend npm run db:upsert-admin
  fi
else
  echo "WARN: missing .env.staging — skip staging"
fi

if [[ -f .env.prod ]]; then
  echo "==> rebuild prod"
  docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
  bash _ensure-locations.sh docker-compose.prod.yml .env.prod prod
  if [[ -n "${ADMIN_EMAIL_PROD:-}" && -n "${ADMIN_PASSWORD_PROD:-}" ]]; then
    echo "==> upsert prod admin"
    docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T \
      -e "ADMIN_EMAIL=${ADMIN_EMAIL_PROD}" \
      -e "ADMIN_PASSWORD=${ADMIN_PASSWORD_PROD}" \
      backend npm run db:upsert-admin
  fi
else
  echo "WARN: missing .env.prod — skip prod"
fi

echo "==> verify"
curl -sS "https://staging.waniconnect.com/api/locations/status" || true
echo
curl -sS "https://waniconnect.com/api/locations/status" || true
echo
echo "Done. Hard-refresh /admin (or unregister service worker once) after web rebuild."
