export const PARTNER_LIFECYCLE_ORDER = [
  'IMPORTED',
  'CONTACTED',
  'INVITED',
  'CLAIMED',
  'PROFILE_COMPLETED',
  'VERIFIED',
  'ACTIVE',
  'MATCHED',
  'SUCCESS_CLOSED',
];

export const PARTNER_LIFECYCLE_LABELS = {
  IMPORTED: 'Imported',
  CONTACTED: 'Contacted',
  INVITED: 'Invited',
  CLAIMED: 'Claimed',
  PROFILE_COMPLETED: 'Profile completed',
  VERIFIED: 'Verified',
  ACTIVE: 'Active',
  MATCHED: 'Matched',
  SUCCESS_CLOSED: 'Success / closed',
};

export function lifecycleLabel(stage) {
  return PARTNER_LIFECYCLE_LABELS[stage] || stage?.replace(/_/g, ' ') || '—';
}

export function buildWhatsAppShareText({ type, communityName, candidateName, matchName, link, score }) {
  const base = communityName ? `From ${communityName} on Wani Connect` : 'Wani Connect';
  if (type === 'invite') {
    return `Namaste! Join ${communityName || 'our community'} on Wani Connect.\n\nCreate your matrimonial profile:\n${link}`;
  }
  if (type === 'profile') {
    return `${base}\n\nView ${candidateName}'s profile:\n${link}`;
  }
  if (type === 'match') {
    return `${base}\n\nA suitable match has been found${candidateName ? ` for ${candidateName}` : ''}${matchName ? ` — ${matchName}` : ''}${score ? ` (${score}% compatibility)` : ''}.\n\nReview on Wani Connect:\n${link}`;
  }
  return link || base;
}
