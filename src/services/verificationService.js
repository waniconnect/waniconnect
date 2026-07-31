import api from './api';

export async function getVerificationStatus() {
  const response = await api.get('/verification/me');
  return response.data;
}

export async function getBrowseAccess() {
  const response = await api.get('/verification/browse-access');
  return response.data;
}

export async function getMatchingEssentialsAccess(surface = 'matching') {
  const response = await api.get('/verification/matching-essentials', {
    params: { surface },
  });
  return response.data;
}

export async function recordBrowseView(profileId) {
  const response = await api.post('/verification/browse/view', { profileId });
  return response.data;
}

export function isAadhaarBrowseLimitError(error) {
  const payload = error?.response?.data;
  const nested = typeof payload?.message === 'object' ? payload.message : null;
  const code = payload?.code || nested?.code || null;
  return error?.response?.status === 403 && code === 'AADHAAR_BROWSE_LIMIT_REACHED';
}

export function getAadhaarBrowseLimitPayload(error) {
  const payload = error?.response?.data || {};
  const nested = typeof payload?.message === 'object' ? payload.message : null;
  return { ...payload, ...(nested || {}) };
}

export function resolveAadhaarContentType(file) {
  const raw = String(file?.type || '').toLowerCase();
  if (raw === 'image/jpg') return 'image/jpeg';
  if (['application/pdf', 'image/jpeg', 'image/png'].includes(raw)) return raw;
  const name = String(file?.name || '').toLowerCase();
  if (name.endsWith('.pdf')) return 'application/pdf';
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
  return '';
}

export async function uploadMaskedAadhaar(profileId, file) {
  const contentType = resolveAadhaarContentType(file);
  if (!contentType) {
    throw new Error('Upload a PDF, JPG, or PNG file.');
  }

  const presign = await api.post('/verification/masked-aadhaar/presign', {
    profileId,
    contentType,
    fileSizeBytes: file.size,
    originalFileName: file.name,
  });

  const session = presign.data;

  // Upload via Nest (not browser→S3). Phone/LAN PWAs otherwise hit S3 CORS
  // and surface a useless "Failed to fetch".
  const form = new FormData();
  form.append('file', file, file.name || 'masked-aadhaar');
  await api.post(
    `/verification/masked-aadhaar/${session.verificationDocumentId}/upload`,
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
      // Non-secure contexts (http://LAN-IP) may lack subtle crypto — optional.
    }
  }

  const complete = await api.post('/verification/masked-aadhaar/complete', {
    verificationDocumentId: session.verificationDocumentId,
    checksumSha256,
  });
  return complete.data;
}
