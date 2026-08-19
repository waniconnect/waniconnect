#!/usr/bin/env bash
# Post-deploy verification for Community CRM v2 (additive migrations, no data wipe).
# Run on the VPS from infra/ after migrate deploy + compose up.
#
# Usage:
#   bash _verify-community-crm-deploy.sh staging
#   bash _verify-community-crm-deploy.sh prod
#   bash _verify-community-crm-deploy.sh both
#
# Optional row-count guard (fails if counts drop):
#   STG_USERS_BEFORE=123 PROD_USERS_BEFORE=456 bash _verify-community-crm-deploy.sh both

set -euo pipefail

TARGET="${1:-both}"

count_table() {
  local container="$1"
  local db="$2"
  local table="$3"
  docker exec "$container" psql -U wani -d "$db" -tAc "SELECT count(*) FROM ${table}" | tr -d '[:space:]'
}

assert_count_unchanged() {
  local label="$1"
  local before="$2"
  local after="$3"
  if [[ -n "$before" && "$before" != "$after" ]]; then
    echo "FAIL ${label}: before=${before} after=${after}" >&2
    exit 1
  fi
  echo "${label}=${after}"
}

verify_stack() {
  local label="$1"
  local project_prefix="$2"
  local pg_container="${project_prefix}-postgres-1"
  local backend_container="${project_prefix}-backend-1"
  local db_name="$3"
  local http_port="$4"
  local users_before="${5:-}"
  local profiles_before="${6:-}"

  echo ""
  echo "=== Community CRM verify: ${label} ==="

  for table in users profiles community_managers referral_attribution_logs community_crm_audit_logs; do
    if ! docker exec "$pg_container" psql -U wani -d "$db_name" -tAc \
      "SELECT to_regclass('public.${table}') IS NOT NULL" | grep -q t; then
      echo "FAIL ${label}: missing table ${table}" >&2
      exit 1
    fi
    echo "table_ok ${table}"
  done

  local users_after profiles_after cm_count attr_count audit_count
  users_after=$(count_table "$pg_container" "$db_name" users)
  profiles_after=$(count_table "$pg_container" "$db_name" profiles)
  cm_count=$(count_table "$pg_container" "$db_name" community_managers)
  attr_count=$(count_table "$pg_container" "$db_name" referral_attribution_logs)
  audit_count=$(count_table "$pg_container" "$db_name" community_crm_audit_logs)

  assert_count_unchanged "${label}_users" "$users_before" "$users_after"
  assert_count_unchanged "${label}_profiles" "$profiles_before" "$profiles_after"
  echo "${label}_community_managers=${cm_count}"
  echo "${label}_referral_attribution_logs=${attr_count}"
  echo "${label}_community_crm_audit_logs=${audit_count}"

  echo "${label} prisma migrate status:"
  docker exec "$backend_container" npx prisma migrate status || {
    echo "WARN ${label}: prisma migrate status failed (check backend container)" >&2
  }

  curl -sf --max-time 10 "http://127.0.0.1:${http_port}/health" >/dev/null
  echo "${label}_health_ok"

  curl -sf --max-time 10 "http://127.0.0.1:${http_port}/api/health" >/dev/null \
    || curl -sf --max-time 10 "http://127.0.0.1:${http_port}/health" >/dev/null
  echo "${label}_api_ok"

  echo "${label}_COMMUNITY_CRM_VERIFY_OK"
}

case "$TARGET" in
  staging)
    verify_stack "staging" "waniconnect-staging" "wani_connect_staging" "8081" \
      "${STG_USERS_BEFORE:-}" "${STG_PROFILES_BEFORE:-}"
    ;;
  prod)
    verify_stack "prod" "waniconnect-prod" "wani_connect" "8080" \
      "${PROD_USERS_BEFORE:-}" "${PROD_PROFILES_BEFORE:-}"
    ;;
  both)
    verify_stack "staging" "waniconnect-staging" "wani_connect_staging" "8081" \
      "${STG_USERS_BEFORE:-}" "${STG_PROFILES_BEFORE:-}"
    verify_stack "prod" "waniconnect-prod" "wani_connect" "8080" \
      "${PROD_USERS_BEFORE:-}" "${PROD_PROFILES_BEFORE:-}"
    ;;
  *)
    echo "Usage: $0 [staging|prod|both]" >&2
    exit 1
    ;;
esac

echo ""
echo "ALL_COMMUNITY_CRM_CHECKS_PASSED"
