/**
 * Attribution for who clicked Interest on a profile.
 * Backend: CREATOR → 'family', CANDIDATE → 'candidate'.
 */

export function normalizeInterestSenderKind(value) {
  if (value === 'family' || value === 'candidate') return value;
  return null;
}

export function interestSentByLabel(kind) {
  const normalized = normalizeInterestSenderKind(kind);
  if (normalized === 'family') return 'Interest sent by family';
  if (normalized === 'candidate') return 'Interest sent by candidate';
  return null;
}

export function interestSentByShortLabel(kind) {
  const normalized = normalizeInterestSenderKind(kind);
  if (normalized === 'family') return 'From family';
  if (normalized === 'candidate') return 'From candidate';
  return null;
}
