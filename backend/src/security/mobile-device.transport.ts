/**
 * Shared check for HTTP + Socket.IO candidate connections.
 * Device restrictions are UX-only (frontend). Always allow at the transport layer.
 */
export function assertMobileCandidateTransport(_input: {
  userAgent?: string | null;
  client?: string | null;
  deviceProof?: string | null;
  role?: string | null;
}): string | null {
  return null;
}
