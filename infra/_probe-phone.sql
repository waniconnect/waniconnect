SELECT id, role, "fullName", email, phone, "phoneCountryCode", "isActive", "isBanned", "createdAt"
FROM users
WHERE phone LIKE '%7620224341%'
   OR regexp_replace(COALESCE(phone,''), '\D', '', 'g') LIKE '%7620224341%';

SELECT id, role, "fullName", email, phone, "isActive", "isBanned"
FROM users
WHERE "isActive" = false OR "isBanned" = true
ORDER BY "updatedAt" DESC
LIMIT 40;

SELECT id, status, direction, "inviteEmail", "invitePhone", "profileId", "acceptedAt", "createdAt"
FROM profile_invites
WHERE "invitePhone" LIKE '%7620224341%'
ORDER BY "createdAt" DESC
LIMIT 20;

SELECT id, "candidateFullName", "candidateEmail", "candidatePhone", "candidateUserId", "createdByUserId", "isClaimed"
FROM profiles
WHERE "candidatePhone" LIKE '%7620224341%';
