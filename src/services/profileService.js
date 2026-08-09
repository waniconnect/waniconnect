import api, { API_LONG_REQUEST_TIMEOUT_MS } from './api';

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
 * PATCH /profile/step1/:id — candidate basics (gender, DOB, relation, …).
 */
export async function updateStep1(profileId, data) {
  const res = await api.patch(`/profile/step1/${profileId}`, data);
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

/** POST /profile/:id/generate-about — AI/template About Me from profile facts. */
export async function generateAboutMe(profileId) {
  const res = await api.post(`/profile/${profileId}/generate-about`);
  return res.data;
}

/** POST /profile/assist/icebreakers — first-message suggestions for a target profile. */
export async function generateIcebreakers(targetProfileId) {
  const res = await api.post('/profile/assist/icebreakers', { targetProfileId });
  return res.data;
}

/** POST /profile/:id/coach — completeness coach tips. */
export async function generateProfileCoach(profileId) {
  const res = await api.post(`/profile/${profileId}/coach`);
  return res.data;
}

/** POST /profile/:id/photo-tips — photo guidance for the photos step. */
export async function generatePhotoTips(profileId) {
  const res = await api.post(`/profile/${profileId}/photo-tips`);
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
 * POST /upload/profile-photo/confirm
 * Server verifies the S3 object is a real JPG/PNG before profile attach.
 */
export async function confirmProfilePhoto(storageKey) {
  const res = await api.post('/upload/profile-photo/confirm', { storageKey });
  return res.data;
}

/**
 * DELETE /upload/profile-photo
 * Deletes a photo from S3 by its storageKey.
 */
export async function deleteProfilePhoto(storageKey) {
  await api.delete('/upload/profile-photo', { data: { storageKey } });
}

export async function getBiodataImportAvailability(profileId) {
  const res = await api.get('/biodata-imports/availability', {
    params: profileId ? { profileId } : undefined,
  });
  return res.data;
}

export async function createBiodataImport(profileId, file) {
  const contentType = resolveBiodataContentType(file);
  if (!contentType) {
    throw new Error('Choose a PDF, JPG, or PNG biodata.');
  }

  const presign = await api.post('/biodata-imports/presign', {
    profileId,
    contentType,
    fileSizeBytes: file.size,
    originalFileName: file.name || defaultBiodataFileName(contentType),
  });
  const session = presign.data;

  // Upload via Nest (not browser→S3). Phone/LAN PWAs otherwise hit S3 CORS
  // and surface a useless "Failed to fetch".
  const form = new FormData();
  form.append('file', file, file.name || defaultBiodataFileName(contentType));
  await api.post(`/biodata-imports/${session.biodataImportId}/upload`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    maxBodyLength: Infinity,
    maxContentLength: Infinity,
    timeout: API_LONG_REQUEST_TIMEOUT_MS,
  });

  let checksumSha256;
  if (globalThis.crypto?.subtle) {
    try {
      const digest = await globalThis.crypto.subtle.digest('SHA-256', await file.arrayBuffer());
      checksumSha256 = [...new Uint8Array(digest)]
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Non-secure contexts (http://LAN-IP) may lack subtle crypto — optional.
    }
  }

  const completed = await api.post(
    `/biodata-imports/${session.biodataImportId}/complete`,
    { checksumSha256 },
    { timeout: API_LONG_REQUEST_TIMEOUT_MS },
  );
  return completed.data;
}

function resolveBiodataContentType(file) {
  const raw = String(file?.type || '').toLowerCase();
  if (raw === 'image/jpg') return 'image/jpeg';
  if (['application/pdf', 'image/jpeg', 'image/png'].includes(raw)) return raw;
  const name = String(file?.name || '').toLowerCase();
  if (name.endsWith('.pdf')) return 'application/pdf';
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
  return '';
}

function defaultBiodataFileName(contentType) {
  if (contentType === 'application/pdf') return 'biodata.pdf';
  if (contentType === 'image/png') return 'biodata.png';
  return 'biodata.jpg';
}

export async function getBiodataImport(importId) {
  const res = await api.get(`/biodata-imports/${importId}`);
  return res.data;
}

/** Stage-1 Gemini bilingual vision JSON (mr/en tree). Requires auth. */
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

