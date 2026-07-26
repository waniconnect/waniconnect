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
| clamav   | 3310          | private network only |

## Optional biodata OCR import

The biodata importer is disabled by default. To enable it:

1. Create a Google Document AI Enterprise OCR processor in a region that supports Marathi, such as `asia-south1`.
2. Grant the backend service account Document AI API User and Vertex AI User access.
3. Set `BIODATA_IMPORT_ENABLED=true` and complete the `GOOGLE_*` and `BIODATA_CLAMAV_*` values in `infra/.env`.
4. On Google-hosted workloads, use Application Default Credentials. On a VPS, base64-encode the service-account JSON into `GOOGLE_SERVICE_ACCOUNT_JSON_BASE64`; never commit the JSON or encoded value.
5. Rebuild the backend. The UI action appears only after `/api/biodata-imports/availability` confirms OCR, private S3, and malware scanning are configured.

Uploaded PDF/JPG/PNG files are encrypted in the private KYC bucket, scanned by ClamAV, processed asynchronously, and deleted after extraction. Review drafts expire after 24 hours.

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

Terminate TLS at Cloudflare (recommended) or your cloud load balancer / certbot.

### Cloudflare + bot protection (recommended)

Rate limits alone cannot stop a volumetric DDoS. For production:

1. Point the domain at Cloudflare and set the DNS record to **proxied** (orange cloud).
2. Enable Cloudflare WAF / Bot Fight Mode (or Super Bot Fight Mode on paid plans).
3. Create a **Turnstile** widget (or reuse existing) and set in backend / `infra/.env`:
   - `TURNSTILE_SITE_KEY` (public; e.g. WaniConnect Auth `0x4AAAAAAD-e_LgunEuWcI6x`)
   - `TURNSTILE_SECRET` (private; Spin name — `TURNSTILE_SECRET_KEY` still works as alias)
   - Optionally `TURNSTILE_REQUIRED=true` so the API refuses to boot without Turnstile
4. Keep origin IP private (firewall so only Cloudflare can reach the VPS).

Nginx restores the visitor IP from `CF-Connecting-IP` using `infra/nginx/cloudflare-ips.conf`
so per-IP rate limits stay accurate behind Cloudflare.

Update `CLIENT_URL` / `ALLOWED_ORIGINS` to `https://…`.

## Local development (without Docker)

```bash
# Terminal 1
cd backend && npm run start:dev

# Terminal 2
npm run dev
```

Next.js dev server proxies `/api` and `/socket.io` to `http://127.0.0.1:4000`.
