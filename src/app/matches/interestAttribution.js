/**
 * Attribution for who clicked Interest on a profile.
 * Backend: CREATOR → 'family', CANDIDATE → 'candidate'.
 */

export function normalizeInterestSenderKind(value) {
  if (value === 'family' || value === 'candidate') return value;
  return null;
}

/** @param {import('i18next').TFunction} [t] */
export function interestSentByLabel(kind, t) {
  const normalized = normalizeInterestSenderKind(kind);
  if (normalized === 'family') return t ? t('interestBadge.sentByFamily') : 'Interest sent by family';
  if (normalized === 'candidate') return t ? t('interestBadge.sentByCandidate') : 'Interest sent by candidate';
  return null;
}

/** @param {import('i18next').TFunction} [t] */
export function interestSentByShortLabel(kind, t) {
  const normalized = normalizeInterestSenderKind(kind);
  if (normalized === 'family') return t ? t('interestBadge.fromFamily') : 'From family';
  if (normalized === 'candidate') return t ? t('interestBadge.fromCandidate') : 'From candidate';
  return null;
}
