/** NestJS URL in local dev (port 4000, same host as the React dev server). */
export function getDevBackendOrigin() {
  const port = process.env.REACT_APP_API_PORT || '4000';
  const host = typeof window !== 'undefined' ? window.location.hostname : '127.0.0.1';
  return `http://${host}:${port}`;
}

export function resolveApiBaseUrl() {
  const configured = process.env.REACT_APP_API_URL?.trim();
  if (configured) {
    return configured.replace(/\/$/, '');
  }
  if (process.env.NODE_ENV === 'development') {
    return `${getDevBackendOrigin()}/api`;
  }
  return '/api';
}
