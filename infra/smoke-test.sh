#!/usr/bin/env bash
# Smoke test for WaniConnect Docker stack (run from infra/)
set -euo pipefail

BASE_URL="${SMOKE_BASE_URL:-http://localhost}"

echo "==> Health: $BASE_URL/health"
curl -fsS "$BASE_URL/health" | grep -q '"status":"ok"' && echo "OK"

echo "==> Landing page: $BASE_URL/"
curl -fsS -o /dev/null -w "HTTP %{http_code}\n" "$BASE_URL/" | grep -q "200"

echo "==> API (unauthenticated): $BASE_URL/api/auth/login"
code=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"nope@example.com","password":"wrong"}')
# Nest returns 401/400 for bad credentials — either means API is up
if [ "$code" = "401" ] || [ "$code" = "400" ] || [ "$code" = "404" ]; then
  echo "OK (HTTP $code)"
else
  echo "Unexpected HTTP $code"
  exit 1
fi

echo "==> PWA manifest: $BASE_URL/manifest.json"
curl -fsS -o /dev/null -w "HTTP %{http_code}\n" "$BASE_URL/manifest.json" | grep -q "200"

echo "All smoke checks passed."
