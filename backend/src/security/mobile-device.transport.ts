import {
  getDeviceGateSecret,
  isMobileDeviceGuardDisabled,
  isMobilePhoneUserAgent,
  verifyDeviceProof,
} from './mobile-device.util';
import { WANI_CLIENT_VALUE } from './allow-desktop.decorator';

/**
 * Shared check for HTTP + Socket.IO candidate connections.
 * Returns null when allowed, or a short reason when blocked.
 */
export function assertMobileCandidateTransport(input: {
  userAgent?: string | null;
  client?: string | null;
  deviceProof?: string | null;
  role?: string | null;
}): string | null {
  if (isMobileDeviceGuardDisabled()) return null;

  const role = String(input.role || '');
  if (role === 'ADMIN' || role === 'STAFF' || role === 'COMMUNITY_MANAGER') {
    return null;
  }

  if (!isMobilePhoneUserAgent(input.userAgent)) {
    return 'mobile_ua_required';
  }
  if (String(input.client || '').trim() !== WANI_CLIENT_VALUE) {
    return 'wani_client_required';
  }

  const secret = getDeviceGateSecret();
  if (secret && input.deviceProof && !verifyDeviceProof(input.deviceProof, input.userAgent, secret)) {
    return 'device_proof_invalid';
  }

  return null;
}
