#!/usr/bin/env bash
set -euo pipefail
echo "=== local origin timings ==="
curl -sS -o /dev/null -w 'html total=%{time_total} ttfb=%{time_starttransfer}\n' http://127.0.0.1:8080/
curl -sS -o /dev/null -w 'js total=%{time_total} size=%{size_download}\n' http://127.0.0.1:8080/static/js/main.59464a5a.js
curl -sS -o /dev/null -w 'loc total=%{time_total}\n' http://127.0.0.1:8080/api/locations/status
curl -sS -o /dev/null -w 'health total=%{time_total}\n' http://127.0.0.1:8080/health
echo "=== edge ==="
curl -sS -o /dev/null -w 'edge_html total=%{time_total} ttfb=%{time_starttransfer}\n' -H 'Host: waniconnect.com' http://127.0.0.1/
echo "=== backend warn/error ==="
docker logs --tail 200 waniconnect-prod-backend-1 2>&1 | grep -iE 'slow|error|warn|timeout|prisma|OOM|heap' | tail -40 || true
echo "=== db sizes ==="
docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -Atc "SELECT relname||'='||n_live_tup FROM pg_stat_user_tables ORDER BY n_live_tup DESC LIMIT 15;"
echo "=== sample login + dashboard timing ==="
# try play-review or find a way - skip if no creds
echo DONE
