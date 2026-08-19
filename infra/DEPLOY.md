# WaniConnect — Hostinger deploy checklist

Stack: **PostgreSQL 17** + **NestJS** + **React (CRA)** + **Nginx**, two isolated Compose projects + edge router.

| Env | URL | Compose | Env file | Local ports |
|-----|-----|---------|----------|-------------|
| Staging | `https://staging.waniconnect.com` | `docker-compose.staging.yml` | `.env.staging` | HTTP `127.0.0.1:8081`, DB `127.0.0.1:5433` |
| Prod | `https://waniconnect.com` | `docker-compose.prod.yml` | `.env.prod` | HTTP `127.0.0.1:8080`, DB `127.0.0.1:5432` |
| Edge | public `:80` | `edge/docker-compose.yml` | — | Routes by `Host` |

Repo: `https://github.com/waniconnect/waniconnect`

## Why Docker?

Docker runs Postgres, Nest, the static web image, and nginx as **matching containers** on the VPS. You avoid “works on my laptop” drift, get one-command rebuilds per env, and keep staging/prod isolated (separate containers + volumes + secrets). Local day-to-day coding still uses `npm start` / `npm run start:dev` without Docker.

## Prerequisites

- Hostinger KVM 2 (or similar): Ubuntu 22.04+, Docker Engine 24+, Compose v2
- Domain DNS you control (`waniconnect.com`)
- Cloudflare account (recommended) for TLS + orange-cloud proxy
- Secrets: JWT, chat encryption, device-gate, ZeptoMail, AWS/S3, WhatsApp (prod)

## 1. VPS bootstrap

```bash
# As root / sudo
apt update && apt install -y git curl
curl -fsSL https://get.docker.com | sh
usermod -aG docker $USER   # re-login after
ufw allow OpenSSH
ufw allow 80/tcp
ufw enable
```

Clone:

```bash
cd /opt
git clone https://github.com/waniconnect/waniconnect.git
cd waniconnect/infra
```

## 2. Staging env file

```bash
cp .env.staging.example .env.staging
nano .env.staging   # set strong secrets; CLIENT_URL=https://staging.waniconnect.com
```

Use **different** `JWT_SECRET`, `CHAT_ENCRYPTION_SECRET`, and `WANI_DEVICE_GATE_SECRET` than prod.

## 3. Start staging

```bash
docker compose -f docker-compose.staging.yml --env-file .env.staging up -d --build
```

First boot runs `prisma migrate deploy`.

**City search (required once):** GeoNames tables start empty. Import once per environment; later deploys **skip automatically** when the catalog is already healthy (≥ ~500k cities), so redeploys stay fast and never wipe a working catalog.

```bash
# Safe on every deploy (no-op if ready):
bash _ensure-locations.sh docker-compose.staging.yml .env.staging staging
# or:
docker compose -f docker-compose.staging.yml --env-file .env.staging exec backend npm run locations:import

# Full rebuild only when you intentionally want it:
FORCE_LOCATIONS_IMPORT=1 bash _ensure-locations.sh docker-compose.staging.yml .env.staging staging
# or: npm run locations:import:force
```

(Same for prod compose file.) Verify: `curl https://staging.waniconnect.com/api/locations/status` → `"ready":true`.

Admin user (from VPS, after healthy):

```bash
cd /opt/waniconnect/backend
export DATABASE_URL="postgresql://wani:YOUR_STAGING_PASSWORD@127.0.0.1:5433/wani_connect_staging?schema=public"
export ADMIN_EMAIL="staging-admin@waniconnect.com"
export ADMIN_PASSWORD="your-strong-password"
npm ci
npm run db:upsert-admin
```

Or exec into the staging backend container and run the upsert script with env vars set there.

Local smoke (on VPS, before DNS):

```bash
SMOKE_BASE_URL=http://127.0.0.1:8081 ./smoke-test.sh
```

## 4. Edge + DNS + Cloudflare

```bash
cd /opt/waniconnect/infra/edge
docker compose up -d
```

Cloudflare DNS (proxied / orange cloud):

- `A` `@` → VPS IP  
- `A` `www` → VPS IP (optional)  
- `A` `staging` → VPS IP  

SSL/TLS mode: **Full** (origin speaks HTTP:80; Cloudflare terminates HTTPS).

Set staging CORS already in `.env.staging`. Rebuild backend if you change URLs after first boot.

Public smoke:

```bash
SMOKE_BASE_URL=https://staging.waniconnect.com ./smoke-test.sh
```

## 5. Production (separate stack + DB)

```bash
cd /opt/waniconnect/infra
# First time only — copies service keys from staging, generates new JWT/chat/device/db secrets:
bash _bootstrap-prod-env.sh

docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build

# Edge must join both compose networks (see edge/docker-compose.yml)
cd edge && docker compose up -d --force-recreate

SMOKE_BASE_URL=http://127.0.0.1:8080 ./smoke-test.sh
curl -fsS https://waniconnect.com/health
curl -fsS https://staging.waniconnect.com/health

# Admin (fresh empty prod DB)
bash ../_create-prod-admin.sh   # writes infra/.prod-admin.tmp on the VPS
```

Routing after cutover:

| Host | Stack |
|------|--------|
| `https://waniconnect.com` | **prod** (`:8080`) |
| `https://www.waniconnect.com` | 301 → apex |
| `https://staging.waniconnect.com` | staging (`:8081`) |

## 6. Day-2 commands

```bash
# Logs
docker compose -f docker-compose.staging.yml --env-file .env.staging logs -f backend

# Redeploy one env after git pull
cd /opt/waniconnect && git pull
cd infra
docker compose -f docker-compose.staging.yml --env-file .env.staging up -d --build

# Free RAM on KVM 2 when not QA'ing
docker compose -f docker-compose.staging.yml --env-file .env.staging stop
```

## 6b. Community CRM v2 deploy verify

After applying Phase 3–4 migrations (`referral_attribution_logs`, manual referral enums):

```bash
cd /opt/waniconnect/infra
# Snapshot counts (optional guard — script fails if counts drop)
export STG_USERS_BEFORE=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
export PROD_USERS_BEFORE=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
export STG_PROFILES_BEFORE=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
export PROD_PROFILES_BEFORE=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')

bash _verify-community-crm-deploy.sh both
```

**Kill switches** (backend `.env` — restart backend only, no web rebuild):

| Env | Effect |
|-----|--------|
| `COMMUNITY_CRM_V2_ENABLED=false` | Disables all v2 sub-features |
| `COMMUNITY_CRM_MANUAL_ADD_ENABLED=false` | Blocks manual CRM add |
| `COMMUNITY_CRM_ANALYTICS_ENABLED=false` | Hides analytics + blocks API |
| `COMMUNITY_CRM_BULK_CRM_ENABLED=false` | Disables pipeline bulk CRM |
| `COMMUNITY_CRM_ADMIN_OVERSIGHT_ENABLED=false` | Hides admin oversight panel |
| `COMMUNITY_CRM_ADMIN_REASSIGN_ENABLED=false` | Blocks admin referral reassign |

Flags default **ON**. CM UI reads `GET /api/community/crm-features`; admin reads `GET /api/admin/community-crm-features`.

## 7. Release habit (tags)

- Build/test on staging → tag `vX.Y.Z-rc.N`  
- Promote same commit to prod → tag `vX.Y.Z`  

Example:

```bash
git tag v0.1.0-rc.1 && git push origin v0.1.0-rc.1
# after QA
git tag v0.1.0 && git push origin v0.1.0
```

## Safety

- Never commit `.env.prod` / `.env.staging`
- Never point staging at the prod database
- Prefer separate S3 buckets or key prefixes for staging uploads
- Keep VPS firewall: SSH + 80 (Cloudflare); do not expose 5432/8080/8081 publicly (already bound to 127.0.0.1)
