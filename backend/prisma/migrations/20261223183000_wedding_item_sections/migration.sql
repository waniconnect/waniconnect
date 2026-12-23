-- Additive wedding checklist sections, quantities stay on the item, and a
-- one-time list version so deleted template rows are not recreated.

ALTER TABLE "wedding_plans" ADD COLUMN IF NOT EXISTS "listsVersion" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "wedding_checklist_items" ADD COLUMN IF NOT EXISTS "sectionEn" TEXT;
ALTER TABLE "wedding_checklist_items" ADD COLUMN IF NOT EXISTS "sectionMr" TEXT;
