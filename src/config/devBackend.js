/** NestJS URL in local dev when a direct socket connection is required. */
export function getDevBackendOrigin() {
  const port = process.env.REACT_APP_API_PORT || '4000';
  const host = typeof window !== 'undefined' ? window.location.hostname : '127.0.0.1';
  return `http://${host}:${port}`;
}

/**
 * REST API base URL.
 * Dev: same-origin `/api` → CRA setupProxy forwards to Nest (works on LAN without opening :4000).
 * Prod: nginx `/api`.
 */
export function resolveApiBaseUrl() {
  const configured = process.env.REACT_APP_API_URL?.trim();
  if (configured) {
    return configured.replace(/\/$/, '');
  }
  if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
    return '/api';
  }
  return '/api';
}
