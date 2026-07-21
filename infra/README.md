# WaniConnect — Production deployment

Stack: **PostgreSQL 17** + **NestJS 11** + **Next.js 16** + **Nginx**.

## Prerequisites

- Docker Engine 24+ and Docker Compose v2
- AWS S3 bucket, ZeptoMail Send Mail Token, and WhatsApp Business API credentials (production)
- Domain pointed at your VPS (optional for local smoke test)

## First-time setup

### 1. Configure environment

```bash
cd infra
cp .env.example .env
# Edit .env — set POSTGRES_PASSWORD, JWT_SECRET, CHAT_ENCRYPTION_SECRET, AWS, ZeptoMail, WhatsApp, etc.
```

`CLIENT_URL` and `ALLOWED_ORIGINS` must match your public URL (e.g. `https://app.waniconnect.com`).

### 2. Build and start

```bash
docker compose up -d --build
```

On first boot the backend runs `prisma migrate deploy` automatically.

### 3. Create admin user

After containers are healthy:

```bash
# From repo root (uses host Node + backend scripts; DB exposed on localhost:5432)
cd backend
# Point at the compose Postgres — adjust password/user to match infra/.env
set DATABASE_URL=postgresql://wani:YOUR_PASSWORD@localhost:5432/wani_connect?schema=public
set ADMIN_EMAIL=superadmin@waniconnect.com
set ADMIN_PASSWORD=your-strong-password
npm run db:upsert-admin
```

Or inside the backend container (requires npx tsx on first run):

```bash
docker compose exec backend sh -c "npx tsx scripts/upsert-admin-user.cjs"
```

### 4. Smoke test

```bash
# Linux / macOS / Git Bash
./smoke-test.sh

# Windows PowerShell
./smoke-test.ps1
```

Expected: HTTP 200 on `/health`, `/api` reachable, landing page HTML from `/`.

## Service map

| Service  | Internal port | Public |
|----------|---------------|--------|
| nginx    | 80            | `HTTP_PORT` (default 80) |
| web      | 3000          | via nginx `/` |
| backend  | 4000          | via nginx `/api`, `/socket.io`, `/health` |
| postgres | 5432          | `POSTGRES_PORT` (default 5432) |

## Fresh database reset (empty VPS)

```bash
docker compose down -v
docker compose up -d --build
# then db:upsert-admin again
```

## Logs & ops

```bash
docker compose logs -f backend
docker compose logs -f web
docker compose ps
docker compose restart backend
```

## TLS (production)

Terminate TLS at your cloud load balancer, or add a certbot sidecar / Caddy in front of this stack. Update `CLIENT_URL` / `ALLOWED_ORIGINS` to `https://…`.

## Local development (without Docker)

```bash
# Terminal 1
cd backend && npm run start:dev

# Terminal 2
npm run dev
```

Next.js dev server proxies `/api` and `/socket.io` to `http://127.0.0.1:4000`.
