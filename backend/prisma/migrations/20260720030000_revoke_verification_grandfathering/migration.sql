-- Require masked Aadhaar for every profile, including previously grandfathered accounts.
-- Keep APPROVED only when an approved verification document already exists.

UPDATE "profiles" AS p
SET
  "verificationStatus" = 'DOCUMENT_PENDING',
  "verificationGrandfatheredAt" = NULL,
  "verificationReviewedAt" = NULL,
  "verificationReviewedByUserId" = NULL,
  "verificationDecisionReason" = NULL
WHERE p."verificationStatus" = 'APPROVED'
  AND NOT EXISTS (
    SELECT 1
    FROM "verification_documents" AS vd
    WHERE vd."profileId" = p."id"
      AND vd."status" = 'APPROVED'
      AND vd."purgedAt" IS NULL
  );

-- Clear leftover grandfather markers even if status already changed.
UPDATE "profiles"
SET "verificationGrandfatheredAt" = NULL
WHERE "verificationGrandfatheredAt" IS NOT NULL;
