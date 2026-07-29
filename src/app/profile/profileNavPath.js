/**
 * Profile deep-link helpers (Phase 6).
 * Prefer `/profile/{name}~{token}` so refresh/share still resolve without router state.
 */

export function slugifyProfileName(value) {
  const text = String(value || 'profile').trim().toLowerCase();
  return text
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'profile';
}

export function encodeProfileIdToken(profileId) {
  if (!profileId) return '';
  try {
    return btoa(String(profileId))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
  } catch {
    return '';
  }
}

export function decodeProfileIdToken(token) {
  if (!token) return '';
  try {
    const normalized = token.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
    return atob(padded);
  } catch {
    return '';
  }
}

export function extractProfileIdFromSlugParam(routeSlug) {
  if (!routeSlug || routeSlug === 'view') return '';
  const separatorIndex = routeSlug.lastIndexOf('~');
  if (separatorIndex === -1) {
    // Bare UUID / cuid in the path (legacy or direct id).
    return routeSlug;
  }
  const token = routeSlug.slice(separatorIndex + 1);
  return decodeProfileIdToken(token);
}

/**
 * Resolve which profile to load. Prefer the id embedded in the URL so stale
 * `location.state.profileId` from a previous notification/home navigation cannot
 * override a different profile in the path.
 */
export function resolveSelectedProfileId({
  routeSlug,
  stateProfileId = '',
  fallbackId = '',
} = {}) {
  const slug = String(routeSlug || '');
  if (slug && slug !== 'view') {
    if (slug.includes('~')) {
      const fromUrl = extractProfileIdFromSlugParam(slug);
      if (fromUrl) return fromUrl;
    } else if (/^[a-z0-9_]+$/i.test(slug)) {
      // Bare cuid/uuid path (legacy), not a hyphenated name slug like "atharva-wani".
      return slug;
    }
  }
  if (stateProfileId) return String(stateProfileId);
  if (fallbackId) return String(fallbackId);
  return '';
}

/** In-app path that survives refresh (id embedded when available). */
export function buildProfilePath(name, profileId) {
  const slug = slugifyProfileName(name);
  const token = encodeProfileIdToken(profileId);
  return token ? `/profile/${slug}~${token}` : `/profile/${slug}`;
}
