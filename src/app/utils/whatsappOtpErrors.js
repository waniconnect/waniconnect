/**
 * Map backend WhatsApp OTP failures into short, user-facing copy.
 * Prefer the server message when it is already clear.
 */
export function formatWhatsAppOtpError(error, fallback = 'Could not send a WhatsApp code. Please try again.') {
  const raw = error?.response?.data?.message || error?.message || '';
  const message = Array.isArray(raw) ? raw.join(' ') : String(raw || '');
  const lower = message.toLowerCase();

  if (!message) return fallback;

  if (lower.includes('valid phone') || lower.includes('country code')) {
    return 'Enter a valid WhatsApp number for the selected country code.';
  }
  if (lower.includes('not configured') || lower.includes('whatsapp otp is not configured')) {
    return 'WhatsApp delivery is temporarily unavailable. Please try again shortly, or use email OTP if offered.';
  }
  // Surface template / config mismatches as-is — do not remap to "number unreachable".
  if (
    lower.includes('template mismatch')
    || lower.includes('header_image')
    || lower.includes('whatsapp invite template')
    || lower.includes('whatsapp delivery failed')
  ) {
    return message;
  }
  if (lower.includes('failed to send whatsapp') || lower.includes('undeliverable')) {
    return "We couldn't reach this number on WhatsApp. Confirm it has WhatsApp, then try again.";
  }
  if (lower.includes('too many')) {
    return message;
  }

  return message || fallback;
}
