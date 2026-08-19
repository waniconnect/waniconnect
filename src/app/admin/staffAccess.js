export function scoreStaffPassword(password) {
  const value = String(password || '');
  if (!value) return { score: 0, label: 'Enter a password', tone: 'neutral' };
  if (value.length < 8) return { score: 1, label: 'Too short', tone: 'red' };

  let score = 2;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  if (value.length >= 12) score += 1;
  score = Math.min(score, 5);

  if (score <= 2) return { score, label: 'Weak', tone: 'red' };
  if (score === 3) return { score, label: 'Fair', tone: 'amber' };
  if (score === 4) return { score, label: 'Good', tone: 'green' };
  return { score, label: 'Strong', tone: 'green' };
}

export function relativeStaffTime(value) {
  if (!value) return 'Never';
  const ms = Date.now() - new Date(value).getTime();
  if (Number.isNaN(ms) || ms < 0) return '—';
  const mins = Math.floor(ms / 60_000);
  if (mins < 2) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}
