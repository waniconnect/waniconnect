#!/usr/bin/env bash
# Phase A–E safe deploy: preserve envs, rebuild staging then prod, additive SQL only.
# NEVER: docker compose down -v, volume rm, prisma migrate reset, drop/truncate users.
set -euo pipefail
cd /opt/waniconnect

cp -a infra/.env.staging /tmp/.env.staging.bak
cp -a infra/.env.prod /tmp/.env.prod.bak

tar xzf /tmp/wani-deploy.tgz

cp -a /tmp/.env.staging.bak infra/.env.staging
cp -a /tmp/.env.prod.bak infra/.env.prod

ensure_photo_browse_env() {
  local envf="$1"
  local changed=0
  if ! grep -qE '^[[:space:]]*PHOTO_BROWSE_GATE_ENABLED=' "$envf" 2>/dev/null; then
    printf '\n# Added by phase-ae deploy — photo hard-block (Discover)\nPHOTO_BROWSE_GATE_ENABLED=true\n' >> "$envf"
    changed=1
  fi
  if ! grep -qE '^[[:space:]]*PHOTO_BROWSE_LIMIT=' "$envf" 2>/dev/null; then
    printf 'PHOTO_BROWSE_LIMIT=3\n' >> "$envf"
    changed=1
  else
    # Product: 3 free Discover glances without a photo (raise from earlier 2).
    local photo_lim
    photo_lim=$(grep -E '^[[:space:]]*PHOTO_BROWSE_LIMIT=' "$envf" | head -1 | cut -d= -f2- | tr -d '[:space:]')
    if [[ "$photo_lim" == "2" ]]; then
      sed -i 's/^[[:space:]]*PHOTO_BROWSE_LIMIT=.*/PHOTO_BROWSE_LIMIT=3/' "$envf"
      changed=1
    fi
  fi
  if ! grep -qE '^[[:space:]]*AADHAAR_BROWSE_LIMIT=' "$envf" 2>/dev/null; then
    printf 'AADHAAR_BROWSE_LIMIT=4\n' >> "$envf"
    changed=1
  else
    # Soft selfie browse product default is 4 (do not lower existing higher limits).
    local cur
    cur=$(grep -E '^[[:space:]]*AADHAAR_BROWSE_LIMIT=' "$envf" | head -1 | cut -d= -f2- | tr -d '[:space:]')
    if [[ "$cur" =~ ^[0-9]+$ ]] && [[ "$cur" -lt 4 ]]; then
      sed -i 's/^[[:space:]]*AADHAAR_BROWSE_LIMIT=.*/AADHAAR_BROWSE_LIMIT=4/' "$envf"
      changed=1
    fi
  fi
  if [[ "$changed" -eq 1 ]]; then
    echo "Ensured photo/selfie browse env on $envf"
  fi
}
ensure_photo_browse_env infra/.env.staging
ensure_photo_browse_env infra/.env.prod

apply_phase_ae_sql() {
  local container="$1"
  local db="$2"
  echo "==> Additive Phase A–E SQL on $db (idempotent)"
  docker exec -i "$container" psql -U wani -d "$db" -v ON_ERROR_STOP=1 <<'SQL'
CREATE TABLE IF NOT EXISTS "profile_share_links" (
    "code" VARCHAR(10) NOT NULL,
    "profile_id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "profile_share_links_pkey" PRIMARY KEY ("code")
);
CREATE INDEX IF NOT EXISTS "profile_share_links_expires_at_idx"
  ON "profile_share_links" ("expires_at");
CREATE INDEX IF NOT EXISTS "idx_profile_share_links_expires_at"
  ON "profile_share_links" ("expires_at");
DO $$ BEGIN
  ALTER TABLE "profile_share_links"
    ADD CONSTRAINT "profile_share_links_profile_id_fkey"
    FOREIGN KEY ("profile_id") REFERENCES "profiles"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "photo_browse_glances" (
    "id" TEXT NOT NULL,
    "viewer_user_id" TEXT NOT NULL,
    "target_profile_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "photo_browse_glances_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "photo_browse_glances_viewer_user_id_target_profile_id_key"
  ON "photo_browse_glances" ("viewer_user_id", "target_profile_id");
CREATE INDEX IF NOT EXISTS "photo_browse_glances_viewer_user_id_created_at_idx"
  ON "photo_browse_glances" ("viewer_user_id", "created_at");
DO $$ BEGIN
  ALTER TABLE "photo_browse_glances"
    ADD CONSTRAINT "photo_browse_glances_viewer_user_id_fkey"
    FOREIGN KEY ("viewer_user_id") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "photo_browse_glances"
    ADD CONSTRAINT "photo_browse_glances_target_profile_id_fkey"
    FOREIGN KEY ("target_profile_id") REFERENCES "profiles"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
SQL
}

STG_USERS_BEFORE=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
PROD_USERS_BEFORE=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
STG_PROFILES_BEFORE=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
PROD_PROFILES_BEFORE=$(docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
echo "BEFORE stg_users=$STG_USERS_BEFORE prod_users=$PROD_USERS_BEFORE stg_profiles=$STG_PROFILES_BEFORE prod_profiles=$PROD_PROFILES_BEFORE"

cd /opt/waniconnect/infra
sed -i 's/\r$//' _ensure-locations.sh _deploy-phase-ae.sh 2>/dev/null || true
chmod +x _deploy-phase-ae.sh 2>/dev/null || true

echo "==> Rebuild STAGING (no volume wipe)"
docker compose -f docker-compose.staging.yml --env-file .env.staging up -d --build web backend nginx

echo "==> STAGING prisma migrate deploy (additive)"
docker compose -f docker-compose.staging.yml --env-file .env.staging exec -T backend npx prisma migrate deploy || true
apply_phase_ae_sql waniconnect-staging-postgres-1 wani_connect_staging

bash _ensure-locations.sh docker-compose.staging.yml .env.staging staging || echo "locations staging warn"

echo "==> STAGING health"
curl -sS --max-time 15 http://127.0.0.1:8081/health; echo
curl -sS --max-time 15 http://127.0.0.1:8081/api/health; echo || true

STG_USERS_MID=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM users" | tr -d '[:space:]')
STG_PROFILES_MID=$(docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT count(*) FROM profiles" | tr -d '[:space:]')
test "$STG_USERS_BEFORE" = "$STG_USERS_MID"
test "$STG_PROFILES_BEFORE" = "$STG_PROFILES_MID"
echo STAGING_COUNTS_UNCHANGED_OK

echo "==> Rebuild PROD (no volume wipe; no prisma migrate reset)"
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build web backend nginx
apply_phase_ae_sql waniconnect-prod-postgres-1 wani_connect

bash _ensure-locations.sh docker-compose.prod.yml .env.prod prod || echo "locations prod warn"

echo "==> PROD health"
curl -sS --max-time 15 http://127.0.0.1:8080/health; echo
curl -sS --max-time 15 http://127.0.0.1:8080/api/health; echo || true

echo "==> Reload edge nginx"
cd /opt/waniconnect/infra/edge
docker compose up -d --force-recreate
sleep 2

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

docker exec waniconnect-staging-postgres-1 psql -U wani -d wani_connect_staging -tAc "SELECT to_regclass('public.profile_share_links'), to_regclass('public.photo_browse_glances')"
docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -tAc "SELECT to_regclass('public.profile_share_links'), to_regclass('public.photo_browse_glances')"

echo DEPLOY_PHASE_AE_OK
