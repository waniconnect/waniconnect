#!/usr/bin/env bash
# Ensure GeoNames catalog is ready. Safe to run on every deploy.
# Default import skips when geo_* already has ≥ ~500k cities (no truncate).
# Set FORCE_LOCATIONS_IMPORT=1 to wipe + reimport.
set -euo pipefail

COMPOSE_FILE="${1:?compose file required}"
ENV_FILE="${2:?env file required}"
LABEL="${3:-locations}"

cd /opt/waniconnect/infra

STATUS_URL="${STATUS_URL:-}"
if [[ -z "$STATUS_URL" ]]; then
  if [[ "$COMPOSE_FILE" == *prod* ]]; then
    STATUS_URL="http://127.0.0.1:8080/api/locations/status"
  else
    STATUS_URL="http://127.0.0.1:8081/api/locations/status"
  fi
fi

echo "==> [$LABEL] locations status BEFORE: $(curl -s --max-time 10 "$STATUS_URL" || echo unavailable)"

if [[ "${FORCE_LOCATIONS_IMPORT:-0}" == "1" ]]; then
  echo "==> [$LABEL] FORCE_LOCATIONS_IMPORT=1 — full GeoNames reimport"
  docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" exec -T \
    -e GEONAMES_FORCE=1 \
    backend npm run locations:import:force
else
  echo "==> [$LABEL] ensuring locations catalog (skip-if-ready)"
  docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" exec -T \
    backend npm run locations:import
fi

AFTER="$(curl -s --max-time 10 "$STATUS_URL" || echo unavailable)"
echo "==> [$LABEL] locations status AFTER: $AFTER"

# Fail deploy only if status endpoint reports not ready (when reachable).
if echo "$AFTER" | grep -q '"ready":false'; then
  echo "ERROR: [$LABEL] locations catalog not ready after ensure" >&2
  exit 1
fi
if echo "$AFTER" | grep -q '"ready":true'; then
  echo "==> [$LABEL] locations OK"
fi
