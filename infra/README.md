# WaniConnect — Infrastructure

**PostgreSQL 17** + **NestJS** + **React (CRA) static** + **Nginx**.

For the full Hostinger + Cloudflare + staging/prod checklist, see **[DEPLOY.md](./DEPLOY.md)**.

## Environments

| Env | Hostname | Compose file | Env file |
|-----|----------|--------------|----------|
| Staging | `staging.waniconnect.com` | `docker-compose.staging.yml` | `.env.staging` |
| Production | `waniconnect.com` | `docker-compose.prod.yml` | `.env.prod` |
| Edge | `:80` by `Host` | `edge/docker-compose.yml` | — |

Staging and prod use **separate Docker projects, Postgres volumes, and secrets**.

## Quick start (VPS)

```bash
cd infra
cp .env.staging.example .env.staging   # fill secrets
docker compose -f docker-compose.staging.yml --env-file .env.staging up -d --build

cd edge && docker compose up -d
```

Then point Cloudflare DNS at the VPS (see DEPLOY.md).

Production:

```bash
cp .env.prod.example .env.prod
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

## Smoke tests

```bash
# Staging stack directly
SMOKE_BASE_URL=http://127.0.0.1:8081 ./smoke-test.sh

# Prod stack directly
SMOKE_BASE_URL=http://127.0.0.1:8080 ./smoke-test.sh

# Via public hostname (after DNS + Cloudflare)
SMOKE_BASE_URL=https://staging.waniconnect.com ./smoke-test.sh
```

PowerShell: `./smoke-test.ps1 -BaseUrl http://127.0.0.1:8081`

## Service map (per stack)

| Service | Role |
|---------|------|
| postgres | Isolated DB volume |
| backend | NestJS + Prisma migrate on boot |
| web | CRA build served by nginx on `:3000` |
| nginx | `/api`, `/socket.io`, `/health` → backend; `/` → web |

Edge binds public **80** and proxies to `127.0.0.1:8080` (prod) or `:8081` (staging).

## TLS

Terminate TLS at **Cloudflare** (orange-cloud). Origin nginx speaks HTTP. Rate limits restore real client IPs via `CF-Connecting-IP` + `nginx/cloudflare-ips.conf`.

## Local development (no Docker)

```bash
# Terminal 1
cd backend && npm run start:dev

# Terminal 2 (repo root)
npm start
```

CRA proxies `/api` and `/socket.io` to Nest. Use `npm run start:lan` / `start:https` for phone PWA testing on LAN.

## Optional biodata OCR

Disabled by default in staging/dev examples. **Production signup expects this on.**

In `infra/.env.prod` set:

```bash
BIODATA_IMPORT_ENABLED=true
S3_KYC_BUCKET_NAME=your-kyc-bucket
GOOGLE_CLOUD_PROJECT=your-gcp-project
GOOGLE_VERTEX_LOCATION=global
GOOGLE_GEMINI_MODEL=gemini-2.5-flash
GOOGLE_SERVICE_ACCOUNT_JSON_BASE64=<base64 of service-account JSON>
```

Then rebuild/restart the backend. If any of these are missing, signup shows “Biodata import is not available right now.” Check backend logs for `Biodata import unavailable. Missing/invalid: …`.

## Fresh database reset (one env)

```bash
docker compose -f docker-compose.staging.yml --env-file .env.staging down -v
docker compose -f docker-compose.staging.yml --env-file .env.staging up -d --build
```

**Warning:** `-v` deletes that env’s Postgres volume only (staging vs prod are separate).
