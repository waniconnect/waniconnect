#!/usr/bin/env bash
# Import GeoNames into PROD only. Does not touch users/profiles volumes.
# Safe by default: skips when catalog already ready. Set FORCE_LOCATIONS_IMPORT=1 to rebuild.
set -euo pipefail
cd /opt/waniconnect/infra
sed -i 's/\r$//' _ensure-locations.sh 2>/dev/null || true
bash _ensure-locations.sh docker-compose.prod.yml .env.prod prod
echo "USERS=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc 'SELECT count(*) FROM users' 2>/dev/null || echo n/a)"
echo "STAGING_STILL=$(curl -s --max-time 10 http://127.0.0.1:8081/api/locations/status || true)"
echo "IMPORT_DONE"
