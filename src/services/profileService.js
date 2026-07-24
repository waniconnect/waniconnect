import api from './api';

/**
 * GET /profile/me
 * Returns the profile belonging to the currently authenticated user.
 * - CANDIDATE: their own profile (candidateUserId = their userId)
 * - CREATOR:   the most recent profile they created (createdByUserId = their userId)
 */
export async function getMyProfile() {
  const res = await api.get('/profile/me');
  return res.data;
}

/**
 * GET /profile/:id
 * Fetch a full profile by its ID. Requires a valid Bearer token.
 */
export async function getProfile(id) {
  const res = await api.get(`/profile/${id}`);
  return res.data;
}

/**
 * PATCH /profile/step2/:id
 * Save "Tell Us About Yourself" data — cultural, kundali, about text.
 * Sends only the provided fields; the backend ignores undefined values.
 */
export async function updateStep2(profileId, data) {
  const res = await api.patch(`/profile/step2/${profileId}`, data);
  return res.data;
}

/**
 * PATCH /profile/step3/:id
 * Save "Personal Details" — physical attributes, lifestyle, interests.
 */
export async function updateStep3(profileId, data) {
  const res = await api.patch(`/profile/step3/${profileId}`, data);
  return res.data;
}

/**
 * PATCH /profile/step4/:id
 * Save "Career & Education" — employment status, educations, employments, businesses, income sources.
 */
export async function updateStep4(profileId, data) {
  const res = await api.patch(`/profile/step4/${profileId}`, data);
  return res.data;
}

/**
 * PATCH /profile/step5/:id
 * Save "Family Background" — parents, grandparents, siblings, relatives, addresses.
 */
export async function updateStep5(profileId, data) {
  const res = await api.patch(`/profile/step5/${profileId}`, data);
  return res.data;
}

/**
 * POST /upload/profile-photo/presign
 * Returns a short-lived S3 presigned PUT URL for direct browser upload.
 * @param {string} contentType - e.g. 'image/jpeg'
 * @param {number} fileSizeBytes
 * @returns {{ uploadUrl: string, storageKey: string, publicUrl: string }}
 */
export async function presignProfilePhoto(contentType, fileSizeBytes) {
  const res = await api.post('/upload/profile-photo/presign', { contentType, fileSizeBytes });
  return res.data;
}

/**
 * DELETE /upload/profile-photo
 * Deletes a photo from S3 by its storageKey.
 */
export async function deleteProfilePhoto(storageKey) {
  await api.delete('/upload/profile-photo', { data: { storageKey } });
}

export async function getBiodataImportAvailability() {
  const res = await api.get('/biodata-imports/availability');
  return res.data;
}

export async function createBiodataImport(profileId, file) {
  const presign = await api.post('/biodata-imports/presign', {
    profileId,
    contentType: file.type,
    fileSizeBytes: file.size,
    originalFileName: file.name,
  });
  const session = presign.data;
  const upload = await fetch(session.uploadUrl, {
    method: 'PUT',
    headers: session.uploadHeaders,
    body: file,
  });
  if (!upload.ok) throw new Error('Biodata upload failed');

  let checksumSha256;
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', await file.arrayBuffer());
    checksumSha256 = [...new Uint8Array(digest)]
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  const completed = await api.post(
    `/biodata-imports/${session.biodataImportId}/complete`,
    { checksumSha256 },
  );
  return completed.data;
}

export async function getBiodataImport(importId) {
  const res = await api.get(`/biodata-imports/${importId}`);
  return res.data;
}

/** Stage-1 Gemini OCR JSON only (lines/personal/family/contact). */
export async function getBiodataGeminiDocument(importId) {
  const res = await api.get(`/biodata-imports/${importId}/gemini-document`);
  return res.data;
}

export async function getLatestBiodataImport(profileId) {
  const res = await api.get(`/biodata-imports/profile/${profileId}/latest`);
  return res.data;
}

export async function applyBiodataImport(importId, selectedPaths, values = {}, locations = {}) {
  const res = await api.post(`/biodata-imports/${importId}/apply`, { selectedPaths, values, locations });
  return res.data;
}

export async function cancelBiodataImport(importId) {
  const res = await api.delete(`/biodata-imports/${importId}`);
  return res.data;
}

