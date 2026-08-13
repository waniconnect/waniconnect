#!/usr/bin/env bash
set -euo pipefail
PHONE='7620224341'
docker exec waniconnect-prod-postgres-1 psql -U wani -d wani_connect -v ON_ERROR_STOP=1 <<SQL
SELECT 'USERS_BY_PHONE' AS q;
SELECT id, role, "fullName", email, phone, "phoneCountryCode", "isActive", "isBanned", "createdAt"
FROM users
WHERE phone LIKE '%${PHONE}%'
   OR regexp_replace(COALESCE(phone,''), '\D', '', 'g') LIKE '%${PHONE}%'
   OR email ILIKE '%${PHONE}%';

SELECT 'USERS_INACTIVE' AS q;
SELECT id, role, "fullName", email, phone, "isActive", "isBanned"
FROM users
WHERE "isActive" = false OR "isBanned" = true
ORDER BY "updatedAt" DESC
LIMIT 30;

SELECT 'INVITES' AS q;
SELECT id, status, direction, "inviteEmail", "invitePhone", "profileId", "acceptedAt", "expiresAt", "createdAt"
FROM profile_invites
WHERE "invitePhone" LIKE '%${PHONE}%'
ORDER BY "createdAt" DESC
LIMIT 20;

SELECT 'PROFILES' AS q;
SELECT id, "candidateFullName", "candidateEmail", "candidatePhone", "candidateUserId", "createdByUserId", "isClaimed"
FROM profiles
WHERE "candidatePhone" LIKE '%${PHONE}%'
LIMIT 20;

SELECT 'EMAIL_FROM_INVITE_USERS' AS q;
SELECT u.id, u.role, u."fullName", u.email, u.phone, u."isActive"
FROM users u
WHERE u.email IN (
  SELECT lower("inviteEmail") FROM profile_invites WHERE "invitePhone" LIKE '%${PHONE}%' AND "inviteEmail" IS NOT NULL
);
SQL
