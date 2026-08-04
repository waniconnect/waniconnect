export function getGoogleCredentials(): Record<string, string> | undefined {
  const configured = process.env.GOOGLE_SERVICE_ACCOUNT_JSON_BASE64?.trim();
  if (!configured) return undefined;
  try {
    const json = configured.startsWith('{')
      ? configured
      : Buffer.from(configured, 'base64').toString('utf8');
    const parsed = JSON.parse(json);
    if (!parsed?.client_email || !parsed?.private_key) {
      throw new Error('missing client_email/private_key');
    }
    return parsed;
  } catch {
    throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON_BASE64 is not valid service-account JSON');
  }
}

/** True when Vertex credentials are present and parseable (does not throw). */
export function hasGoogleCredentials(): boolean {
  try {
    return Boolean(getGoogleCredentials());
  } catch {
    return false;
  }
}
