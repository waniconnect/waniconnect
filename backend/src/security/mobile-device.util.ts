import { createHmac, timingSafeEqual } from 'crypto';
import {
  DEVICE_PROOF_MAX_AGE_MS,
  WANI_CLIENT_VALUE,
} from './allow-desktop.decorator';

const DESKTOP_CONSOLE_ROLES = new Set(['ADMIN', 'STAFF', 'COMMUNITY_MANAGER']);

export function isMobilePhoneUserAgent(userAgent: string | undefined | null): boolean {
  const ua = String(userAgent || '');
  if (!ua) return false;
  const isIPhone = /iPhone/i.test(ua) && !/iPad/i.test(ua);
  const isAndroidPhone = /Android/i.test(ua) && /Mobile/i.test(ua);
  return isIPhone || isAndroidPhone;
}

/**
 * Bind device proofs to a stable class (iphone / android-mobile), not the full
 * User-Agent string. Safari / proxies often tweak UA minutiae between the
 * browser HMAC and what Nest receives, which falsely trip the mobile guard.
 */
export function normalizeUaForDeviceProof(userAgent: string | undefined | null): string {
  const ua = String(userAgent || '');
  if (/iPhone/i.test(ua) && !/iPad/i.test(ua)) return 'iphone';
  if (/Android/i.test(ua) && /Mobile/i.test(ua)) return 'android-mobile';
  return ua;
}

export function isDesktopConsoleRole(role: string | undefined | null): boolean {
  return Boolean(role && DESKTOP_CONSOLE_ROLES.has(role));
}

/**
 * Soft-read JWT payload role without verifying signature.
 * Used only to skip mobile checks for staff consoles; real auth still runs JwtAuthGuard.
 */
export function peekJwtRole(authorizationHeader: string | undefined | null): string | null {
  const raw = String(authorizationHeader || '');
  const token = raw.startsWith('Bearer ') ? raw.slice(7).trim() : '';
  if (!token || token.split('.').length < 2) return null;
  try {
    const payloadJson = Buffer.from(token.split('.')[1], 'base64url').toString('utf8');
    const payload = JSON.parse(payloadJson) as { role?: string };
    return typeof payload.role === 'string' ? payload.role : null;
  } catch {
    return null;
  }
}

export function getDeviceGateSecret(): string | null {
  const value = String(process.env.WANI_DEVICE_GATE_SECRET || '').trim();
  return value || null;
}

export function isMobileDeviceGuardDisabled(): boolean {
  const flag = String(process.env.MOBILE_DEVICE_GUARD_DISABLED || '').trim().toLowerCase();
  return flag === '1' || flag === 'true' || flag === 'yes';
}

/** Path prefixes that are always desktop-safe (staff tools + public pages). */
export function isAlwaysDesktopAllowedPath(path: string): boolean {
  const p = path.replace(/^\/api/, '') || path;
  const normalized = p.startsWith('/') ? p : `/${p}`;

  if (
    normalized.startsWith('/admin')
    || normalized.startsWith('/staff')
    || normalized.startsWith('/community')
    || normalized.startsWith('/vendors')
    || normalized.startsWith('/wedding')
  ) {
    return true;
  }

  if (
    normalized === '/auth/admin/login'
    || normalized === '/auth/staff/login'
    || normalized === '/auth/community/login'
    || normalized === '/auth/staff/create'
  ) {
    return true;
  }

  if (normalized.startsWith('/share-profile/public/')) return true;

  // Chrome/Android fetch push large-icons without the Wani PWA client header.
  if (normalized.startsWith('/notifications/push-avatar/')) return true;
  // Card/thumb image proxy (img tags cannot send device-gate headers).
  if (normalized.startsWith('/upload/photo/')) return true;

  if (
    normalized === '/invite/accept'
    || normalized.startsWith('/invite/otp/')
    || /^\/invite\/[^/]+$/.test(normalized)
  ) {
    return true;
  }

  return false;
}

function hmacProof(tsPart: string, uaKey: string, secret: string): string {
  return createHmac('sha256', secret)
    .update(`${tsPart}.${uaKey}`)
    .digest('hex');
}

function signaturesMatch(sigPart: string, expected: string): boolean {
  try {
    const a = Buffer.from(sigPart.toLowerCase(), 'utf8');
    const b = Buffer.from(expected.toLowerCase(), 'utf8');
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function createDeviceProof(userAgent: string, secret: string, nowMs = Date.now()): string {
  const ts = String(nowMs);
  const uaKey = normalizeUaForDeviceProof(userAgent);
  return `${ts}.${hmacProof(ts, uaKey, secret)}`;
}

export function verifyDeviceProof(
  proof: string | undefined | null,
  userAgent: string | undefined | null,
  secret: string,
  nowMs = Date.now(),
): boolean {
  const raw = String(proof || '').trim();
  const ua = String(userAgent || '');
  if (!raw || !ua) return false;

  const dot = raw.indexOf('.');
  if (dot <= 0) return false;
  const tsPart = raw.slice(0, dot);
  const sigPart = raw.slice(dot + 1);
  if (!/^\d{10,15}$/.test(tsPart) || !/^[a-f0-9]{64}$/i.test(sigPart)) return false;

  const ts = Number(tsPart);
  if (!Number.isFinite(ts) || Math.abs(nowMs - ts) > DEVICE_PROOF_MAX_AGE_MS) return false;

  const normalized = normalizeUaForDeviceProof(ua);
  if (signaturesMatch(sigPart, hmacProof(tsPart, normalized, secret))) return true;
  // Accept legacy proofs bound to the raw UA (pre-normalization clients).
  if (normalized !== ua && signaturesMatch(sigPart, hmacProof(tsPart, ua, secret))) return true;
  return false;
}

export function isValidWaniClientHeader(value: string | undefined | null): boolean {
  return String(value || '').trim() === WANI_CLIENT_VALUE;
}
