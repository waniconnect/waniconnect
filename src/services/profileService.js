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

