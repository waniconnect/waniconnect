/**
 * Discover vs For You ranking for a small community pool.
 *
 * Both tabs show the same eligible people (not skipped/hidden) so the pool
 * never feels empty. Order is what changes:
 *
 * - For You → personal fit first (compatibility, verified, fresh activity,
 *   people you have not sent interest to yet).
 * - Discover → exploratory browse (recently active / newly joined first,
 *   light compatibility weight so it still feels relevant).
 */

function lastSeenBoost(lastSeenAt, windows) {
  if (!lastSeenAt) return 0;
  const date = new Date(lastSeenAt);
  if (Number.isNaN(date.getTime())) return 0;
  const days = (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24);
  for (const [maxDays, points] of windows) {
    if (days < maxDays) return points;
  }
  return 0;
}

function createdBoost(createdAt) {
  if (!createdAt) return 0;
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return 0;
  const days = (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24);
  if (days < 7) return 40;
  if (days < 30) return 18;
  return 0;
}

/** Personalized recommendation score (higher = earlier in For You). */
export function scoreForYou(match, { online = null } = {}) {
  let score = 0;
  score += (Number(match.compatibility) || 0) * 3.2;
  if (match.verified) score += 45;
  if (online === true) score += 28;
  if (match.interestReceived && !match.interestSent) score += 90;
  if (!match.interestSent) score += 18;
  if (match.shortlisted) score += 8;
  score += lastSeenBoost(match.lastSeenAt, [[1, 22], [7, 12], [21, 5]]);
  return score;
}

/** Exploratory browse score (higher = earlier in Discover). */
export function scoreDiscover(match, { online = null } = {}) {
  let score = 0;
  score += createdBoost(match.createdAt);
  score += lastSeenBoost(match.lastSeenAt, [[1, 55], [3, 35], [14, 15]]);
  if (online === true) score += 42;
  if (match.verified) score += 28;
  if (!match.interestSent) score += 22;
  score += (Number(match.compatibility) || 0) * 0.55;
  return score;
}

/**
 * @param {'Discover' | 'For You'} feed
 * @param {Array} matches eligible (already filtered for skipped etc.)
 * @param {(userId: string) => boolean|null} getOnlineStatus
 */
export function rankDiscoverFeed(feed, matches, getOnlineStatus) {
  const list = Array.isArray(matches) ? [...matches] : [];
  const scorer = feed === 'For You' ? scoreForYou : scoreDiscover;

  list.sort((a, b) => {
    const aUser = a?.candidateUserId || a?.createdByUserId || a?.userId || null;
    const bUser = b?.candidateUserId || b?.createdByUserId || b?.userId || null;
    const aOnline = aUser && getOnlineStatus ? getOnlineStatus(aUser) : null;
    const bOnline = bUser && getOnlineStatus ? getOnlineStatus(bUser) : null;
    const diff = scorer(b, { online: bOnline }) - scorer(a, { online: aOnline });
    if (diff !== 0) return diff;
    return String(a?.name || '').localeCompare(String(b?.name || ''));
  });

  return list;
}
