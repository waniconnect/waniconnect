#!/usr/bin/env bash
set -euo pipefail
cd /opt/waniconnect
cp -a infra/.env.staging /tmp/.env.staging.bak
cp -a infra/.env.prod /tmp/.env.prod.bak
tar xzf /tmp/wani-deploy.tgz
cp -a /tmp/.env.staging.bak infra/.env.staging
cp -a /tmp/.env.prod.bak infra/.env.prod
cd infra
docker compose -f docker-compose.staging.yml --env-file .env.staging up -d --build web nginx
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build web nginx
curl -s --max-time 10 http://127.0.0.1:8081/health; echo
curl -s --max-time 10 http://127.0.0.1:8080/health; echo
docker exec waniconnect-prod-web-1 ls /usr/share/nginx/html/static/js
echo DEPLOY_OK