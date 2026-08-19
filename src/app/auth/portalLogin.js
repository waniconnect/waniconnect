const LAST_IDENTIFIER_PREFIX = 'waniconnect.portal.lastIdentifier.';

const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;

/**
 * Classify the current host so staff/admin know whether they are on local,
 * staging, or production. Hostname-only — no backend or DB involved.
 */
export function resolvePortalEnvironment(hostname, nodeEnv = process.env.NODE_ENV) {
  const host = String(hostname || '').trim().toLowerCase();

  if (
    !host
    || host === 'localhost'
    || host === '127.0.0.1'
    || host.endsWith('.localhost')
    || IPV4.test(host)
  ) {
    return { id: 'local', label: 'Local', tone: 'muted' };
  }

  if (host === 'staging.waniconnect.com' || host.startsWith('staging.') || host.includes('.staging.')) {
    return { id: 'staging', label: 'Staging', tone: 'amber' };
  }

  if (host === 'waniconnect.com' || host === 'www.waniconnect.com') {
    return { id: 'production', label: 'Production', tone: 'maroon' };
  }

  if (nodeEnv === 'development') {
    return { id: 'local', label: 'Local', tone: 'muted' };
  }

  return { id: 'other', label: host, tone: 'muted' };
}

export function lastIdentifierStorageKey(role) {
  return `${LAST_IDENTIFIER_PREFIX}${String(role || '').trim().toLowerCase()}`;
}

export function readLastPortalIdentifier(role) {
  if (typeof window === 'undefined') return '';
  try {
    return String(window.localStorage.getItem(lastIdentifierStorageKey(role)) || '').trim();
  } catch {
    return '';
  }
}

export function writeLastPortalIdentifier(role, value) {
  if (typeof window === 'undefined') return;
  try {
    const key = lastIdentifierStorageKey(role);
    const trimmed = String(value || '').trim();
    if (!trimmed) {
      window.localStorage.removeItem(key);
      return;
    }
    window.localStorage.setItem(key, trimmed);
  } catch {
    // Private mode / blocked storage — ignore.
  }
}
