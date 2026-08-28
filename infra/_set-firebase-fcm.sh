#!/usr/bin/env bash
# Add Firebase service account to prod env and restart backend (native Android push).
# Usage (on VPS):
#   bash infra/_set-firebase-fcm.sh /path/to/com-waniconnect-app-firebase-adminsdk.json
set -euo pipefail

JSON_FILE="${1:-}"
ENV_FILE="${2:-/opt/waniconnect/infra/.env.prod}"

if [[ -z "$JSON_FILE" || ! -f "$JSON_FILE" ]]; then
  echo "Usage: bash infra/_set-firebase-fcm.sh /path/to/service-account.json" >&2
  exit 1
fi

python3 - "$JSON_FILE" "$ENV_FILE" <<'PY'
import json, pathlib, re, sys

json_path = pathlib.Path(sys.argv[1])
env_path = pathlib.Path(sys.argv[2])
raw = json_path.read_text(encoding="utf-8")
data = json.loads(raw)
if data.get("type") != "service_account":
    raise SystemExit("Not a service account JSON")
project = data.get("project_id", "")
if project != "com-waniconnect-app":
    print(f"WARN: project_id is {project!r}, expected com-waniconnect-app")

compact = json.dumps(data, separators=(",", ":"))
env_text = env_path.read_text(encoding="utf-8") if env_path.exists() else ""
line = f"FIREBASE_SERVICE_ACCOUNT_JSON={json.dumps(compact)}"
if re.search(r"^FIREBASE_SERVICE_ACCOUNT_JSON=", env_text, flags=re.M):
    env_text = re.sub(r"^FIREBASE_SERVICE_ACCOUNT_JSON=.*$", line, env_text, flags=re.M)
else:
    if env_text and not env_text.endswith("\n"):
        env_text += "\n"
    env_text += f"\n# Native Android FCM (WebView wrapper)\n{line}\n"
env_path.write_text(env_text, encoding="utf-8")
print("Updated", env_path)
PY

cd /opt/waniconnect/infra
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d backend
sleep 8
docker logs waniconnect-prod-backend-1 2>&1 | grep -i FcmPushService | tail -3
echo "Done. Look for: FCM enabled (firebase-admin initialized)."
