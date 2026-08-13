#!/usr/bin/env bash
set -euo pipefail
EMAIL='play.review@waniconnect.com'
PASS='PlayReview!2026'
UA='Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36'
HDR=(-H "Content-Type: application/json" -H "X-Wani-Client: waniconnect-pwa" -H "User-Agent: $UA")

echo "=== login ==="
LOGIN=$(curl -sS -w '\nTIME=%{time_total}' --max-time 30 "${HDR[@]}" \
  -d "{\"identifier\":\"$EMAIL\",\"password\":\"$PASS\"}" \
  http://127.0.0.1:8080/api/auth/login)
echo "$LOGIN" | tail -c 400
TOKEN=$(echo "$LOGIN" | sed -n 's/.*"accessToken":"\([^"]*\)".*/\1/p' | head -1)
if [ -z "$TOKEN" ]; then
  TOKEN=$(echo "$LOGIN" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p' | head -1)
fi
echo "TOKEN_LEN=${#TOKEN}"

AUTH=(-H "Authorization: Bearer $TOKEN" -H "X-Wani-Client: waniconnect-pwa" -H "User-Agent: $UA")

for path in /api/settings/me /api/dashboard/home /api/notifications?limit=100 /api/notifications/push/public-key /api/notifications/push/status /api/biodata-imports/availability; do
  echo "=== $path ==="
  curl -sS -o /tmp/resp.json -w "code=%{http_code} total=%{time_total} ttfb=%{time_starttransfer} size=%{size_download}\n" \
    --max-time 60 "${AUTH[@]}" "http://127.0.0.1:8080$path" || echo FAIL
  head -c 120 /tmp/resp.json; echo
done

echo "=== repeat dashboard 3x ==="
for i in 1 2 3; do
  curl -sS -o /dev/null -w "dash$i total=%{time_total} ttfb=%{time_starttransfer}\n" \
    --max-time 60 "${AUTH[@]}" http://127.0.0.1:8080/api/dashboard/home
done
