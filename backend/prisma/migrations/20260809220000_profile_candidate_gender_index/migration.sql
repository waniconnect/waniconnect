-- Discover opposite-gender filter (additive; safe on live DBs).
CREATE INDEX IF NOT EXISTS "profiles_candidateGender_idx" ON "profiles"("candidateGender");
