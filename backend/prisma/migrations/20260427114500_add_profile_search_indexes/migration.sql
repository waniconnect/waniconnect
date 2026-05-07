-- Improve search performance on commonly filtered profile fields
CREATE INDEX "profiles_candidateDateOfBirth_idx" ON "profiles"("candidateDateOfBirth");
CREATE INDEX "profiles_currentCity_idx" ON "profiles"("currentCity");
CREATE INDEX "profiles_nativePlace_idx" ON "profiles"("nativePlace");
CREATE INDEX "profiles_maritalStatus_idx" ON "profiles"("maritalStatus");
CREATE INDEX "profiles_gotra_idx" ON "profiles"("gotra");
CREATE INDEX "profiles_motherTongue_idx" ON "profiles"("motherTongue");
CREATE INDEX "profiles_employmentStatus_idx" ON "profiles"("employmentStatus");
CREATE INDEX "profiles_familyType_idx" ON "profiles"("familyType");
