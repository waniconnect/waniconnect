import api from './api';

export async function getVerificationStatus() {
  const response = await api.get('/verification/me');
  return response.data;
}

export async function uploadMaskedAadhaar(profileId, file) {
  const presign = await api.post('/verification/masked-aadhaar/presign', {
    profileId,
    contentType: file.type,
    fileSizeBytes: file.size,
    originalFileName: file.name,
  });

  const uploadResponse = await fetch(presign.data.uploadUrl, {
    method: 'PUT',
    headers: presign.data.uploadHeaders,
    body: file,
  });
  if (!uploadResponse.ok) {
    throw new Error(`Document upload failed with status ${uploadResponse.status}.`);
  }

  const complete = await api.post('/verification/masked-aadhaar/complete', {
    verificationDocumentId: presign.data.verificationDocumentId,
  });
  return complete.data;
}
