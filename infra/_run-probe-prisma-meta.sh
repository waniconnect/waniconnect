#!/usr/bin/env bash
set -euo pipefail
echo STAGING_META
docker exec -i waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -v ON_ERROR_STOP=1 < /tmp/_probe-prisma-meta.sql
echo PROD_META
docker exec -i waniconnect-prod-postgres-1 psql -U wani -d wani_connect -v ON_ERROR_STOP=1 < /tmp/_probe-prisma-meta.sql || true
docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT datname FROM pg_database" || true
docker exec waniconnect-prod-postgres-1 psql -U wani -d postgres -tAc "SELECT datname FROM pg_database" || true
