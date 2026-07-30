import { isAllowedMobileAppDevice } from '../app/utils/deviceAccess';

export const WANI_CLIENT_HEADER = 'X-Wani-Client';
export const WANI_CLIENT_VALUE = 'waniconnect-pwa';
export const WANI_DEVICE_PROOF_HEADER = 'X-Wani-Device-Proof';

function getDeviceGateSecret() {
  return String(process.env.REACT_APP_WANI_DEVICE_GATE_SECRET || '').trim();
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hmacSha256Hex(secret, message) {
  if (typeof window === 'undefined' || !window.crypto?.subtle) return null;
  const enc = new TextEncoder();
  const key = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await window.crypto.subtle.sign('HMAC', key, enc.encode(message));
  return toHex(sig);
}

/**
 * Short-lived proof that this request came from the official web client
 * after local mobile-device checks passed. Bound to the current User-Agent.
 */
export async function buildDeviceProofHeaders() {
  if (!isAllowedMobileAppDevice()) {
    return {};
  }

  const headers = {
    [WANI_CLIENT_HEADER]: WANI_CLIENT_VALUE,
  };

  const secret = getDeviceGateSecret();
  const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (!secret || !userAgent) {
    return headers;
  }

  const ts = String(Date.now());
  const sig = await hmacSha256Hex(secret, `${ts}.${userAgent}`);
  if (!sig) return headers;

  headers[WANI_DEVICE_PROOF_HEADER] = `${ts}.${sig}`;
  return headers;
}

/** Socket.IO auth extras (browsers can't always set custom WS headers). */
export async function buildSocketDeviceAuth() {
  const headers = await buildDeviceProofHeaders();
  if (!headers[WANI_CLIENT_HEADER]) return {};
  return {
    client: headers[WANI_CLIENT_HEADER],
    deviceProof: headers[WANI_DEVICE_PROOF_HEADER] || undefined,
  };
}
