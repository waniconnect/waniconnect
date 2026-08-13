#!/usr/bin/env bash
set -euo pipefail

probe() {
  local label="$1" container="$2" db="$3"
  echo "=== $label ==="
  docker exec "$container" psql -U wani -d "$db" -v ON_ERROR_STOP=1 <<'SQL'
SELECT count(*) AS users FROM users;
SELECT count(*) AS profiles FROM profiles;
SELECT typname FROM pg_type WHERE typname IN ('FeedbackCategory', 'FeedbackStatus');
SELECT to_regclass('public.product_feedback') AS product_feedback;
SELECT migration_name, finished_at IS NOT NULL AS done, rolled_back_at IS NOT NULL AS rolled_back
FROM _prisma_migrations
WHERE migration_name LIKE '%feedback%'
   OR migration_name LIKE '%20260805%'
   OR migration_name LIKE '%complexion%'
ORDER BY started_at;
SQL
}

probe STAGING waniconnect-staging-postgres-1 wani_connect_staging
probe PROD waniconnect-prod-postgres-1 wani_connect
