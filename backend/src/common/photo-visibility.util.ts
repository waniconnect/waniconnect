import { PhotoVisibility, Role } from '../prisma/client';

export type PhotoRow = {
  id?: string;
  url?: string | null;
  cardUrl?: string | null;
  thumbUrl?: string | null;
  isPrimary?: boolean | null;
  sortOrder?: number | null;
  [key: string]: unknown;
};

export function normalizePhotoVisibility(
  value: string | PhotoVisibility | null | undefined,
): PhotoVisibility {
  const raw = String(value || '').trim().toUpperCase();
  if (raw === PhotoVisibility.ALL || raw === 'ALL') return PhotoVisibility.ALL;
  // Legacy values from older clients / cached payloads.
  if (raw === 'NONE') return PhotoVisibility.ALL;
  if (raw === 'MATCHES' || raw === 'CANDIDATES') return PhotoVisibility.CANDIDATES;
  return PhotoVisibility.CANDIDATES;
}

function pickPrimaryIndex(photos: PhotoRow[]): number {
  const primaryIdx = photos.findIndex((p) => p.isPrimary && String(p.url || '').trim());
  if (primaryIdx >= 0) return primaryIdx;
  return photos.findIndex((p) => String(p.url || '').trim());
}

/**
 * Primary photo is always kept for viewers who can see the profile.
 * When visibility is CANDIDATES, creators only receive the primary photo.
 */
export function filterPhotosForViewer<T extends PhotoRow>(
  photos: T[] | null | undefined,
  visibility: string | PhotoVisibility | null | undefined,
  viewerRole: string | null | undefined,
  isOwnProfile = false,
): T[] {
  const list = Array.isArray(photos) ? photos.filter((p) => String(p?.url || '').trim()) : [];
  if (!list.length) return [];
  if (isOwnProfile) return list;

  const mode = normalizePhotoVisibility(visibility);
  if (mode === PhotoVisibility.ALL) return list;

  // CANDIDATES: full gallery for candidates; primary only for creators (and other roles).
  if (viewerRole === Role.CANDIDATE) return list;

  const primaryIdx = pickPrimaryIndex(list);
  if (primaryIdx < 0) return [];
  return [list[primaryIdx]];
}

/** Prefer card variant, then original CDN URL (never relative `/api/...` proxy). */
function cardOrOriginalUrl(photo: PhotoRow | null | undefined): string {
  if (!photo) return '';
  const card = String(photo.cardUrl || '').trim();
  if (card) return card;
  return String(photo.url || '').trim();
}

/** Card / list thumbnail: prefer stored card variant; fall back to original CDN URL.
 * Never return a relative `/api/...` proxy here — Discover/img tags must keep working
 * even when variants are not generated yet or the resize endpoint is cold.
 */
export function resolveCardPhotoUrl(
  photos: PhotoRow[] | null | undefined,
  visibility: string | PhotoVisibility | null | undefined,
  viewerRole: string | null | undefined,
  isOwnProfile = false,
): string {
  const filtered = filterPhotosForViewer(photos, visibility, viewerRole, isOwnProfile);
  return cardOrOriginalUrl(filtered[0]);
}

/** Ordered card URLs for Discover swipe (visibility-filtered). */
export function resolveCardPhotoUrls(
  photos: PhotoRow[] | null | undefined,
  visibility: string | PhotoVisibility | null | undefined,
  viewerRole: string | null | undefined,
  isOwnProfile = false,
): string[] {
  const filtered = filterPhotosForViewer(photos, visibility, viewerRole, isOwnProfile);
  return filtered
    .map((photo) => cardOrOriginalUrl(photo))
    .filter(Boolean);
}

/** Dense-list / avatar size. Prefer thumb variant; otherwise original CDN URL. */
export function resolveThumbPhotoUrl(
  photos: PhotoRow[] | null | undefined,
  visibility: string | PhotoVisibility | null | undefined,
  viewerRole: string | null | undefined,
  isOwnProfile = false,
): string {
  const filtered = filterPhotosForViewer(photos, visibility, viewerRole, isOwnProfile);
  const photo = filtered[0];
  if (!photo) return '';
  const thumb = String(photo.thumbUrl || '').trim();
  if (thumb) return thumb;
  const card = String(photo.cardUrl || '').trim();
  if (card) return card;
  return String(photo.url || '').trim();
}
