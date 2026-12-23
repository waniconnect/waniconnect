#!/usr/bin/env bash
# Safe redeploy: extract code, preserve envs, rebuild stacks.
# NEVER: docker compose down -v, volume rm, prisma migrate reset, drop database.
set -euo pipefail
cd /opt/waniconnect

cp -a infra/.env.staging /tmp/.env.staging.bak
cp -a infra/.env.prod /tmp/.env.prod.bak

tar xzf /tmp/wani-deploy.tgz

cp -a /tmp/.env.staging.bak infra/.env.staging
cp -a /tmp/.env.prod.bak infra/.env.prod

# Ensure OTP_PEPPER exists (required in production; never wipe other secrets).
ensure_otp_pepper() {
  local envf="$1"
  if grep -qE '^[[:space:]]*OTP_PEPPER=' "$envf" 2>/dev/null; then
    return 0
  fi
  local pepper
  pepper=$(openssl rand -base64 32 | tr -d '\n')
  printf '\n# Added by safe-deploy — dedicated OTP hash pepper (not JWT_SECRET)\nOTP_PEPPER=%s\n' "$pepper" >> "$envf"
  echo "Added OTP_PEPPER to $envf"
}
ensure_otp_pepper infra/.env.staging
ensure_otp_pepper infra/.env.prod

# Phase 1–6 auth cookies: prefer cookie mode (HttpOnly access + refresh + CSRF).
ensure_auth_cookie_mode() {
  local envf="$1"
  if grep -qE '^[[:space:]]*AUTH_COOKIE_MODE=' "$envf" 2>/dev/null; then
    sed -i 's/^[[:space:]]*AUTH_COOKIE_MODE=.*/AUTH_COOKIE_MODE=cookie/' "$envf"
  else
    printf '\n# Added by safe-deploy — HttpOnly JWT cookies (wani_at / wani_rt / wani_csrf)\nAUTH_COOKIE_MODE=cookie\n' >> "$envf"
  fi
  if ! grep -qE '^[[:space:]]*JWT_ACCESS_EXPIRES_IN=' "$envf" 2>/dev/null; then
    printf 'JWT_ACCESS_EXPIRES_IN=15m\n' >> "$envf"
  fi
  if ! grep -qE '^[[:space:]]*JWT_REFRESH_EXPIRES_IN=' "$envf" 2>/dev/null; then
    printf 'JWT_REFRESH_EXPIRES_IN=7d\n' >> "$envf"
  fi
  echo "Ensured AUTH_COOKIE_MODE=cookie on $envf"
}
ensure_auth_cookie_mode infra/.env.staging
ensure_auth_cookie_mode infra/.env.prod

# Selfie verification (Phase 1–2): prefer SELFIE_* keys so legacy AADHAAR_*=false
# from the temporary disable does not keep Trusted Member off.
ensure_selfie_verification_env() {
  local envf="$1"
  if ! grep -qE '^[[:space:]]*SELFIE_VERIFICATION_ENABLED=' "$envf" 2>/dev/null; then
    printf '\n# Added by safe-deploy — selfie Trusted Member (ON; overrides legacy AADHAAR_* when set)\nSELFIE_VERIFICATION_ENABLED=true\n' >> "$envf"
    echo "Added SELFIE_VERIFICATION_ENABLED=true to $envf"
  fi
  if ! grep -qE '^[[:space:]]*SELFIE_BROWSE_GATE_ENABLED=' "$envf" 2>/dev/null; then
    printf 'SELFIE_BROWSE_GATE_ENABLED=true\n' >> "$envf"
    echo "Added SELFIE_BROWSE_GATE_ENABLED=true to $envf"
  fi
  if ! grep -qE '^[[:space:]]*CHAT_IDENTITY_GATE_ENABLED=' "$envf" 2>/dev/null; then
    printf 'CHAT_IDENTITY_GATE_ENABLED=true\n' >> "$envf"
    echo "Added CHAT_IDENTITY_GATE_ENABLED=true to $envf"
  fi
}
ensure_selfie_verification_env infra/.env.staging
ensure_selfie_verification_env infra/.env.prod

# WhatsApp utility templates (welcome / interest / match) — required in production
# validation; additive only, never overwrite existing values.
ensure_whatsapp_marketing_templates() {
  local envf="$1"
  # Small CloudFront assets — NOT multi-MB site PNGs (Meta accepts then drops IMAGE headers).
  local cdn_base='https://dhnvn4fx8e5iv.cloudfront.net/profile-photos/system'
  local changed=0
  ensure_kv() {
    local key="$1"
    local val="$2"
    if grep -qE "^[[:space:]]*${key}=" "$envf" 2>/dev/null; then
      return 0
    fi
    printf '%s=%s\n' "$key" "$val" >> "$envf"
    changed=1
  }
  # Always point header images at CDN (rewrite legacy waniconnect.com/*.png values).
  set_header_cdn() {
    local key="$1"
    local file="$2"
    local val="${cdn_base}/${file}"
    if grep -qE "^[[:space:]]*${key}=" "$envf" 2>/dev/null; then
      local cur
      cur=$(grep -E "^[[:space:]]*${key}=" "$envf" | head -1 | cut -d= -f2-)
      if [ "$cur" = "$val" ]; then
        return 0
      fi
      sed -i "s|^[[:space:]]*${key}=.*|${key}=${val}|" "$envf"
      changed=1
      return 0
    fi
    printf '%s=%s\n' "$key" "$val" >> "$envf"
    changed=1
  }
  if ! grep -qE '^[[:space:]]*WHATSAPP_WELCOME_CANDIDATE_TEMPLATE_NAME=' "$envf" 2>/dev/null; then
    printf '\n# Added by safe-deploy — WhatsApp MARKETING templates (welcome / interest / match)\n' >> "$envf"
  fi
  ensure_kv WHATSAPP_WELCOME_CANDIDATE_TEMPLATE_NAME welcome_candidate
  ensure_kv WHATSAPP_WELCOME_CANDIDATE_TEMPLATE_LANGUAGE en
  ensure_kv WHATSAPP_WELCOME_CREATOR_TEMPLATE_NAME welcome_creator
  ensure_kv WHATSAPP_WELCOME_CREATOR_TEMPLATE_LANGUAGE en
  set_header_cdn WHATSAPP_WELCOME_HEADER_IMAGE_URL whatsapp-welcome_image.png
  ensure_kv WHATSAPP_INTEREST_RECEIVED_TEMPLATE_NAME interest_received
  ensure_kv WHATSAPP_INTEREST_RECEIVED_TEMPLATE_LANGUAGE en
  set_header_cdn WHATSAPP_INTEREST_RECEIVED_HEADER_IMAGE_URL whatsapp-interest_received.png
  ensure_kv WHATSAPP_MUTUAL_MATCH_TEMPLATE_NAME mutual_match
  ensure_kv WHATSAPP_MUTUAL_MATCH_TEMPLATE_LANGUAGE en
  set_header_cdn WHATSAPP_MUTUAL_MATCH_HEADER_IMAGE_URL whatsapp-mutual_match.png
  # Match proven invite path: CloudFront HTTPS link (not media_id).
  if grep -qE '^[[:space:]]*WHATSAPP_HEADER_IMAGE_MODE=' "$envf" 2>/dev/null; then
    sed -i 's|^[[:space:]]*WHATSAPP_HEADER_IMAGE_MODE=.*|WHATSAPP_HEADER_IMAGE_MODE=link|' "$envf"
  else
    printf 'WHATSAPP_HEADER_IMAGE_MODE=link\n' >> "$envf"
    changed=1
  fi
  if [ "$changed" -eq 1 ]; then
    echo "Ensured WhatsApp MARKETING template env keys on $envf (CDN headers)"
  fi
}
ensure_whatsapp_marketing_templates infra/.env.staging
ensure_whatsapp_marketing_templates infra/.env.prod

# WhatsApp status webhook verify token (file-log delivery/read/failed; no DB).
ensure_whatsapp_webhook_verify_token() {
  local envf="$1"
  if grep -qE '^[[:space:]]*WHATSAPP_WEBHOOK_VERIFY_TOKEN=' "$envf" 2>/dev/null; then
    return 0
  fi
  printf '\n# Added by safe-deploy — Meta WhatsApp webhook verify token\nWHATSAPP_WEBHOOK_VERIFY_TOKEN=wani_wa_verify_2026\n' >> "$envf"
  echo "Added WHATSAPP_WEBHOOK_VERIFY_TOKEN to $envf"
}
ensure_whatsapp_webhook_verify_token infra/.env.staging
ensure_whatsapp_webhook_verify_token infra/.env.prod

# Use repo edge nginx (HSTS/CSP). Cert paths on this host are stable.
sed -i 's/\r$//' infra/_ensure-locations.sh infra/edge/nginx.conf 2>/dev/null || true

STG_USERS_BEFORE=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
PROD_USERS_BEFORE=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
STG_PROFILES_BEFORE=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
PROD_PROFILES_BEFORE=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
echo "BEFORE stg_users=$STG_USERS_BEFORE prod_users=$PROD_USERS_BEFORE stg_profiles=$STG_PROFILES_BEFORE prod_profiles=$PROD_PROFILES_BEFORE"

cd /opt/waniconnect/infra
echo "==> Rebuild STAGING (no volume wipe)"
docker compose -f docker-compose.staging.yml --env-file .env.staging up -d --build

echo "==> Staging migrate deploy (additive only; ignore if already applied)"
docker compose -f docker-compose.staging.yml --env-file .env.staging exec -T backend npx prisma migrate deploy || true

echo "==> Rebuild PROD (no volume wipe; skip prisma migrate — prod has no _prisma_migrations baseline)"
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build

echo "==> Wedding planner + vendor marketplace additive SQL (idempotent; never drops data)"
WEDDING_SQL="/opt/waniconnect/backend/prisma/migrations/20261223160000_add_wedding_planner_and_vendors/migration.sql"
if [ -f "$WEDDING_SQL" ]; then
  docker exec -i waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -v ON_ERROR_STOP=1 < "$WEDDING_SQL" || true
  docker exec -i waniconnect-prod-postgres-1 psql -U wani -d wani_connect -v ON_ERROR_STOP=1 < "$WEDDING_SQL" || true
fi
docker exec -i waniconnect-prod-postgres-1 psql -U wani -d wani_connect -v ON_ERROR_STOP=1 <<'SQL' || true
CREATE TABLE IF NOT EXISTS "whatsapp_template_sends" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "templateName" TEXT NOT NULL,
    "toE164" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'sent',
    "waMessageId" TEXT,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "whatsapp_template_sends_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "whatsapp_template_sends_profileId_templateName_createdAt_idx"
    ON "whatsapp_template_sends"("profileId", "templateName", "createdAt");
CREATE INDEX IF NOT EXISTS "whatsapp_template_sends_toE164_createdAt_idx"
    ON "whatsapp_template_sends"("toE164", "createdAt");
SQL
docker exec -i waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -v ON_ERROR_STOP=1 <<'SQL' || true
CREATE TABLE IF NOT EXISTS "whatsapp_template_sends" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "templateName" TEXT NOT NULL,
    "toE164" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'sent',
    "waMessageId" TEXT,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "whatsapp_template_sends_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "whatsapp_template_sends_profileId_templateName_createdAt_idx"
    ON "whatsapp_template_sends"("profileId", "templateName", "createdAt");
CREATE INDEX IF NOT EXISTS "whatsapp_template_sends_toE164_createdAt_idx"
    ON "whatsapp_template_sends"("toE164", "createdAt");
SQL

echo "==> PROD additive consent_records SQL (idempotent; never drops data)"
docker exec -i waniconnect-prod-postgres-1 psql -U wani -d wani_connect -v ON_ERROR_STOP=1 <<'SQL' || true
CREATE TABLE IF NOT EXISTS "consent_records" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "policyVersion" TEXT NOT NULL,
    "source" TEXT,
    "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "withdrawnAt" TIMESTAMP(3),
    CONSTRAINT "consent_records_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "consent_records_userId_purpose_idx" ON "consent_records"("userId", "purpose");
CREATE INDEX IF NOT EXISTS "consent_records_userId_acceptedAt_idx" ON "consent_records"("userId", "acceptedAt");
DO $$ BEGIN
  ALTER TABLE "consent_records"
    ADD CONSTRAINT "consent_records_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
ALTER TABLE "profile_photos" ADD COLUMN IF NOT EXISTS "cardUrl" TEXT;
ALTER TABLE "profile_photos" ADD COLUMN IF NOT EXISTS "thumbUrl" TEXT;
ALTER TABLE "profile_photos" ADD COLUMN IF NOT EXISTS "cardStorageKey" TEXT;
ALTER TABLE "profile_photos" ADD COLUMN IF NOT EXISTS "thumbStorageKey" TEXT;
CREATE INDEX IF NOT EXISTS "profiles_candidateGender_idx" ON "profiles"("candidateGender");

DO $$ BEGIN
  CREATE TYPE "PlayEarlyAccessStatus" AS ENUM ('PENDING', 'INVITED', 'DECLINED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "play_early_access_requests" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "status" "PlayEarlyAccessStatus" NOT NULL DEFAULT 'PENDING',
    "source" TEXT,
    "userAgent" TEXT,
    "adminNotes" TEXT,
    "invitedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "play_early_access_requests_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "play_early_access_requests_email_key" ON "play_early_access_requests"("email");
CREATE INDEX IF NOT EXISTS "play_early_access_requests_status_createdAt_idx" ON "play_early_access_requests"("status", "createdAt");

CREATE TABLE IF NOT EXISTS "auth_sessions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "refreshTokenHash" TEXT NOT NULL,
    "userAgent" TEXT,
    "ipAddress" TEXT,
    "label" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    CONSTRAINT "auth_sessions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "auth_sessions_refreshTokenHash_key" ON "auth_sessions"("refreshTokenHash");
CREATE INDEX IF NOT EXISTS "auth_sessions_userId_revokedAt_idx" ON "auth_sessions"("userId", "revokedAt");
CREATE INDEX IF NOT EXISTS "auth_sessions_userId_lastSeenAt_idx" ON "auth_sessions"("userId", "lastSeenAt");
DO $$ BEGIN
  ALTER TABLE "auth_sessions"
    ADD CONSTRAINT "auth_sessions_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Self-owned profiles must be profileFor=SELF (stale SON/etc after removeCreator).
UPDATE "profiles"
SET "profileFor" = 'SELF',
    "profileForOther" = NULL,
    "creatorRelation" = ''
WHERE "candidateUserId" IS NOT NULL
  AND "createdByUserId" = "candidateUserId"
  AND "profileFor" IS DISTINCT FROM 'SELF';
SQL

echo "==> PROD additive profile username SQL (idempotent; never drops data)"
docker exec -i waniconnect-prod-postgres-1 psql -U wani -d wani_connect -v ON_ERROR_STOP=1 <<'SQL' || true
DO $$ BEGIN
  CREATE TYPE "UsernameHandleKind" AS ENUM ('PROFILE', 'PERSON');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "profiles"
  ADD COLUMN IF NOT EXISTS "username" TEXT,
  ADD COLUMN IF NOT EXISTS "usernameSearchable" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "usernameChangedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX IF NOT EXISTS "profiles_username_key" ON "profiles"("username");

CREATE TABLE IF NOT EXISTS "username_handles" (
    "username" TEXT NOT NULL,
    "kind" "UsernameHandleKind" NOT NULL,
    "profileId" TEXT,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "username_handles_pkey" PRIMARY KEY ("username")
);

CREATE UNIQUE INDEX IF NOT EXISTS "username_handles_profileId_key" ON "username_handles"("profileId");
CREATE UNIQUE INDEX IF NOT EXISTS "username_handles_userId_key" ON "username_handles"("userId");
CREATE INDEX IF NOT EXISTS "username_handles_kind_idx" ON "username_handles"("kind");

DO $$ BEGIN
  ALTER TABLE "username_handles"
    ADD CONSTRAINT "username_handles_profileId_fkey"
    FOREIGN KEY ("profileId") REFERENCES "profiles"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "username_handles"
    ADD CONSTRAINT "username_handles_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "username_handles"
    ADD CONSTRAINT "username_handles_kind_owner_check"
    CHECK (
      ("kind" = 'PROFILE' AND "profileId" IS NOT NULL AND "userId" IS NULL)
      OR ("kind" = 'PERSON' AND "userId" IS NOT NULL AND "profileId" IS NULL)
    );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
SQL

echo "==> PROD additive user adminNotes SQL (idempotent; never drops data)"
docker exec -i waniconnect-prod-postgres-1 psql -U wani -d wani_connect -v ON_ERROR_STOP=1 <<'SQL' || true
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "adminNotes" TEXT;
SQL

echo "==> PROD additive partner CRM lifecycle SQL (idempotent; never drops data)"
docker exec -i waniconnect-prod-postgres-1 psql -U wani -d wani_connect -v ON_ERROR_STOP=1 <<'SQL' || true
DO $$ BEGIN
  CREATE TYPE "PartnerProfileLifecycle" AS ENUM (
    'IMPORTED', 'CONTACTED', 'INVITED', 'CLAIMED', 'PROFILE_COMPLETED',
    'VERIFIED', 'ACTIVE', 'MATCHED', 'SUCCESS_CLOSED'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "partnerLifecycleStage" "PartnerProfileLifecycle";
ALTER TABLE "community_managers" ADD COLUMN IF NOT EXISTS "logoUrl" TEXT;
ALTER TABLE "community_managers" ADD COLUMN IF NOT EXISTS "whatsappGroups" TEXT;
SQL

docker exec -i waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -v ON_ERROR_STOP=1 <<'SQL' || true
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "adminNotes" TEXT;
SQL

echo "==> STAGING additive partner CRM lifecycle SQL (idempotent)"
docker exec -i waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -v ON_ERROR_STOP=1 <<'SQL' || true
DO $$ BEGIN
  CREATE TYPE "PartnerProfileLifecycle" AS ENUM (
    'IMPORTED', 'CONTACTED', 'INVITED', 'CLAIMED', 'PROFILE_COMPLETED',
    'VERIFIED', 'ACTIVE', 'MATCHED', 'SUCCESS_CLOSED'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "partnerLifecycleStage" "PartnerProfileLifecycle";
ALTER TABLE "community_managers" ADD COLUMN IF NOT EXISTS "logoUrl" TEXT;
ALTER TABLE "community_managers" ADD COLUMN IF NOT EXISTS "whatsappGroups" TEXT;
SQL

docker exec -i waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -v ON_ERROR_STOP=1 <<'SQL' || true
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "adminNotes" TEXT;
SQL

echo "==> STAGING self-owned profileFor normalize (idempotent)"
docker exec -i waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -v ON_ERROR_STOP=1 <<'SQL' || true
UPDATE "profiles"
SET "profileFor" = 'SELF',
    "profileForOther" = NULL,
    "creatorRelation" = ''
WHERE "candidateUserId" IS NOT NULL
  AND "createdByUserId" = "candidateUserId"
  AND "profileFor" IS DISTINCT FROM 'SELF';
SQL

bash _ensure-locations.sh docker-compose.staging.yml .env.staging staging || echo "locations staging warn"
bash _ensure-locations.sh docker-compose.prod.yml .env.prod prod || echo "locations prod warn"

STG_USERS_AFTER=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
PROD_USERS_AFTER=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
STG_PROFILES_AFTER=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
PROD_PROFILES_AFTER=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
echo "AFTER stg_users=$STG_USERS_AFTER prod_users=$PROD_USERS_AFTER stg_profiles=$STG_PROFILES_AFTER prod_profiles=$PROD_PROFILES_AFTER"

test "$STG_USERS_BEFORE" = "$STG_USERS_AFTER"
test "$PROD_USERS_BEFORE" = "$PROD_USERS_AFTER"
test "$STG_PROFILES_BEFORE" = "$STG_PROFILES_AFTER"
test "$PROD_PROFILES_BEFORE" = "$PROD_PROFILES_AFTER"
echo COUNTS_UNCHANGED_OK

curl -s --max-time 10 http://127.0.0.1:8081/health; echo
curl -s --max-time 10 http://127.0.0.1:8080/health; echo
docker exec waniconnect-prod-backend-1 sh -c 'grep -l getPushStatus /app/dist/notifications/*.js | head -1 || true'

echo "==> Reload edge nginx (HSTS/CSP)"
cd /opt/waniconnect/infra/edge
docker compose up -d --force-recreate
sleep 2
curl -sI --max-time 10 -H 'Host: waniconnect.com' http://127.0.0.1/ | tr -d '\r' | grep -Ei 'strict-transport|content-security|x-content-type|x-frame' || true

echo DEPLOY_SAFE_DONE
