#!/usr/bin/env bash
set -euo pipefail
echo STAGING
docker exec -i waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -v ON_ERROR_STOP=1 < /tmp/_probe-feedback.sql
echo PROD
docker exec -i waniconnect-prod-postgres-1 psql -U wani -d wani_connect -v ON_ERROR_STOP=1 < /tmp/_probe-feedback.sql
