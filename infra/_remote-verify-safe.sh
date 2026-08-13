#!/usr/bin/env bash
set -euo pipefail
cd /opt/waniconnect/infra
sed -i 's/\r$//' _ensure-locations.sh
chmod +x _ensure-locations.sh

STG_USERS_BEFORE=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
PROD_USERS_BEFORE=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
STG_PROFILES_BEFORE=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
PROD_PROFILES_BEFORE=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')

bash _ensure-locations.sh docker-compose.staging.yml .env.staging staging
bash _ensure-locations.sh docker-compose.prod.yml .env.prod prod

STG_USERS_AFTER=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
PROD_USERS_AFTER=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
STG_PROFILES_AFTER=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
PROD_PROFILES_AFTER=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')

echo "BEFORE stg_users=$STG_USERS_BEFORE prod_users=$PROD_USERS_BEFORE stg_profiles=$STG_PROFILES_BEFORE prod_profiles=$PROD_PROFILES_BEFORE"
echo "AFTER stg_users=$STG_USERS_AFTER prod_users=$PROD_USERS_AFTER stg_profiles=$STG_PROFILES_AFTER prod_profiles=$PROD_PROFILES_AFTER"

test "$STG_USERS_BEFORE" = "$STG_USERS_AFTER"
test "$PROD_USERS_BEFORE" = "$PROD_USERS_AFTER"
test "$STG_PROFILES_BEFORE" = "$STG_PROFILES_AFTER"
test "$PROD_PROFILES_BEFORE" = "$PROD_PROFILES_AFTER"

echo COUNTS_UNCHANGED_OK
curl -s --max-time 8 http://127.0.0.1:8081/health; echo
curl -s --max-time 8 http://127.0.0.1:8080/health; echo
curl -s --max-time 8 http://127.0.0.1:8081/api/locations/status; echo
curl -s --max-time 8 http://127.0.0.1:8080/api/locations/status; echo
docker ps --format '{{.Names}} {{.Status}}' | sort