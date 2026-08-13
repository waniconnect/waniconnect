#!/usr/bin/env bash
set -euo pipefail
echo "=== public-key ==="
curl -s http://127.0.0.1:8080/api/notifications/push/public-key; echo
echo "=== push_subscriptions count ==="
docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc 'SELECT count(*) FROM push_subscriptions'
echo "=== vapid env present ==="
docker exec waniconnect-prod-backend-1 sh -c 'env | grep -E "^(PUSH_VAPID|VAPID)_" | sed "s/=.*/=SET/" || true'
echo "=== recent backend push logs ==="
docker logs waniconnect-prod-backend-1 --since 48h 2>&1 | grep -E "push|VAPID|No push subscriptions|Web push" | tail -30 || true
