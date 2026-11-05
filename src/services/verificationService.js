import api from './api';

export async function getVerificationStatus() {
  const response = await api.get('/verification/me');
  return response.data;
}

export async function getBrowseAccess() {
  const response = await api.get('/verification/browse-access');
  return response.data;
}

export async function recordBrowseView(profileId) {
  const response = await api.post('/verification/browse/view', { profileId });
  return response.data;
}

function browseLimitCode(error) {
  const payload = error?.response?.data;
  const nested = typeof payload?.message === 'object' ? payload.message : null;
  return payload?.code || nested?.code || null;
}

export function isAadhaarBrowseLimitError(error) {
  return error?.response?.status === 403 && browseLimitCode(error) === 'AADHAAR_BROWSE_LIMIT_REACHED';
}

export function isPhotoBrowseLimitError(error) {
  return error?.response?.status === 403 && browseLimitCode(error) === 'PHOTO_BROWSE_LIMIT_REACHED';
}

export function getAadhaarBrowseLimitPayload(error) {
  const payload = error?.response?.data || {};
  const nested = typeof payload?.message === 'object' ? payload.message : null;
  return { ...payload, ...(nested || {}) };
}

export function getPhotoBrowseLimitPayload(error) {
  const payload = getAadhaarBrowseLimitPayload(error);
  return {
    ...payload,
    photoAccess: payload.photoAccess || payload,
  };
}

/** Selfie verification: JPG/PNG only. */
export function resolveSelfieContentType(file) {
  const raw = String(file?.type || '').toLowerCase();
  if (raw === 'image/jpg') return 'image/jpeg';
  if (['image/jpeg', 'image/png'].includes(raw)) return raw;
  const name = String(file?.name || '').toLowerCase();
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
  return '';
}

/** @deprecated Use resolveSelfieContentType */
export function resolveAadhaarContentType(file) {
  return resolveSelfieContentType(file);
}

export async function uploadVerificationSelfie(profileId, file) {
  const contentType = resolveSelfieContentType(file);
  if (!contentType) {
    throw new Error('Upload a clear selfie as JPG or PNG.');
  }

  const presign = await api.post('/verification/selfie/presign', {
    profileId,
    contentType,
    fileSizeBytes: file.size,
    originalFileName: file.name || 'verification-selfie.jpg',
  });

  const session = presign.data;

  const form = new FormData();
  form.append('file', file, file.name || 'verification-selfie.jpg');
  await api.post(
    `/verification/selfie/${session.verificationDocumentId}/upload`,
    form,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
    },
  );

  let checksumSha256;
  if (globalThis.crypto?.subtle) {
    try {
      const digest = await globalThis.crypto.subtle.digest('SHA-256', await file.arrayBuffer());
      checksumSha256 = [...new Uint8Array(digest)]
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Non-secure contexts may lack subtle crypto — optional.
    }
  }

  const complete = await api.post('/verification/selfie/complete', {
    verificationDocumentId: session.verificationDocumentId,
    checksumSha256,
  });
  return complete.data;
}

/** @deprecated Use uploadVerificationSelfie */
export async function uploadMaskedAadhaar(profileId, file) {
  return uploadVerificationSelfie(profileId, file);
}
