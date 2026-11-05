import { Role } from '../prisma/client';
import { PHOTO_INTEREST_REDIRECT_PATH } from '../interactions/photo-interest-quota';

/** Structured API code — FE shows hard lock + photos deep-link. */
export const PHOTO_BROWSE_LIMIT_CODE = 'PHOTO_BROWSE_LIMIT_REACHED';
export const DEFAULT_PHOTO_BROWSE_LIMIT = 2;
export const PHOTO_BROWSE_REDIRECT_PATH = PHOTO_INTEREST_REDIRECT_PATH;

function browseEnvOn(raw: string | undefined, defaultOn: boolean): boolean {
  const value = String(raw ?? '').trim().toLowerCase();
  if (!value) return defaultOn;
  return value !== 'false' && value !== '0' && value !== 'off';
}

/** Photo hard-block on Discover — defaults ON. Independent of selfie browse gate. */
export function isPhotoBrowseGateEnabled(): boolean {
  if (process.env.PHOTO_BROWSE_GATE_ENABLED !== undefined) {
    return browseEnvOn(process.env.PHOTO_BROWSE_GATE_ENABLED, true);
  }
  return true;
}

export function getPhotoBrowseLimit(): number {
  const raw = Number(process.env.PHOTO_BROWSE_LIMIT);
  if (Number.isFinite(raw) && raw > 0) return Math.floor(raw);
  return DEFAULT_PHOTO_BROWSE_LIMIT;
}

export function isPhotoBrowseRole(role: Role | string | null | undefined): boolean {
  const value = String(role || '').toUpperCase();
  return value === Role.CANDIDATE || value === Role.CREATOR;
}

export function isPhotoBrowseUnlocked(photoCount: number | null | undefined): boolean {
  return Number(photoCount) > 0;
}

export function photoBrowseCopy(input?: { limit?: number }) {
  const limit = Number(input?.limit) > 0 ? Math.floor(Number(input?.limit)) : DEFAULT_PHOTO_BROWSE_LIMIT;
  return {
    title: 'Add a profile photo to continue',
    body: `You've browsed ${limit} profiles. Add at least one clear photo to keep discovering matches on WaniConnect.`,
  };
}
