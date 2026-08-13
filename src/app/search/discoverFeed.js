/**
 * Discover browse ranking for the community pool.
 * For You recommendations are filtered + ranked on the backend (`mode=forYou`),
 * with the same quality tie-break (completion → photos → verification tasks).
 */

import { hasPartnerFitCriteria } from '../profile/compatibility';

export { hasPartnerFitCriteria };

/** Stable feed mode keys (UI labels come from i18n). */
export const DISCOVER_FEED = {
  DISCOVER: 'discover',
  FOR_YOU: 'forYou',
};

export function normalizeDiscoverFeed(feed) {
  if (feed === DISCOVER_FEED.FOR_YOU || feed === 'For You') return DISCOVER_FEED.FOR_YOU;
  return DISCOVER_FEED.DISCOVER;
}

const EDUCATION_RANK = {
  '10th (ssc)': 1,
  '12th (hsc)': 2,
  diploma: 3,
  "bachelor's (pursuing)": 4,
  "bachelor's (completed)": 5,
  'professional (ca / cs / mbbs / llb / b.ed)': 6,
  "master's (pursuing)": 6,
  "master's (completed)": 7,
  'phd (pursuing)': 8,
  'phd (completed)': 9,
};

function norm(v) {
  return String(v ?? '').trim().toLowerCase();
}

function heightToCm(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return null;
  const asNum = Number(raw);
  if (Number.isFinite(asNum) && asNum > 50) return asNum;
  const m = raw.match(/(\d+)\s*'\s*(\d+)/);
  if (m) return Math.round(Number(m[1]) * 30.48 + Number(m[2]) * 2.54);
  return null;
}

function incomeToLpaFromMatch(match) {
  const raw = String(match?.income ?? match?.annualIncome ?? '').trim();
  if (!raw) return null;
  const lower = raw.toLowerCase().replace(/,/g, '');
  const numeric = Number(lower.match(/-?\d+(?:\.\d+)?/)?.[0]);
  if (!Number.isFinite(numeric)) return null;
  const markedAsLpa = /\blpa\b|\blakh\b|\blac\b|\blacs\b|\blakhs\b/i.test(lower);
  const absoluteRupees = !markedAsLpa && Math.abs(numeric) >= 1000;
  return absoluteRupees ? numeric / 100_000 : numeric;
}

/**
 * Whether a Discover search card satisfies the viewer's saved partner prefs
 * (Edit Profile → Partner Preferences / Profile Fit).
 * Missing candidate data for a set preference counts as not matching.
 */
export function matchSatisfiesPartnerPrefs(prefs, match) {
  if (!hasPartnerFitCriteria(prefs) || !match) return false;

  if (prefs.prefAgeMin != null || prefs.prefAgeMax != null) {
    const age = match.age != null ? Number(match.age) : null;
    if (age == null || Number.isNaN(age)) return false;
    if (prefs.prefAgeMin != null && age < Number(prefs.prefAgeMin)) return false;
    if (prefs.prefAgeMax != null && age > Number(prefs.prefAgeMax)) return false;
  }

  if (prefs.prefHeightMin || prefs.prefHeightMax) {
    const h = heightToCm(match.height);
    const min = heightToCm(prefs.prefHeightMin);
    const max = heightToCm(prefs.prefHeightMax);
    if (h == null) return false;
    if (min != null && h < min) return false;
    if (max != null && h > max) return false;
  }

  if (prefs.prefIncomeMinLpa != null) {
    const lpa = incomeToLpaFromMatch(match);
    if (lpa == null || lpa < Number(prefs.prefIncomeMinLpa)) return false;
  }

  if (Array.isArray(prefs.prefMaritalStatuses) && prefs.prefMaritalStatuses.length) {
    const allowed = new Set(prefs.prefMaritalStatuses.map(norm));
    const actual = norm(match.maritalStatus);
    if (!actual || !allowed.has(actual)) return false;
  }

  if (Array.isArray(prefs.prefEducationLevels) && prefs.prefEducationLevels.length) {
    const edu = String(match.education || '').trim();
    if (!edu) return false;
    const exact = new Set(prefs.prefEducationLevels.map(norm));
    const preferredRanks = prefs.prefEducationLevels
      .map((l) => EDUCATION_RANK[norm(l)])
      .filter((r) => r != null);
    const minPref = preferredRanks.length ? Math.min(...preferredRanks) : null;
    const rank = EDUCATION_RANK[norm(edu)];
    const ok = exact.has(norm(edu)) || (minPref != null && rank != null && rank >= minPref);
    if (!ok) return false;
  }

  if (Array.isArray(prefs.prefLocations) && prefs.prefLocations.length) {
    const haystack = norm(match.location);
    if (!haystack) return false;
    const ok = prefs.prefLocations.some((loc) => {
      const needle = norm(loc);
      return needle && haystack.includes(needle);
    });
    if (!ok) return false;
  }

  return true;
}

export function filterMatchesByPartnerPrefs(prefs, matches) {
  const list = Array.isArray(matches) ? matches : [];
  if (!hasPartnerFitCriteria(prefs)) return [];
  return list.filter((m) => matchSatisfiesPartnerPrefs(prefs, m));
}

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

function photoCountOf(match) {
  const n = Number(match?.photoCount);
  if (Number.isFinite(n) && n > 0) return n;
  return match?.photo ? 1 : 0;
}

function completionOf(match) {
  const n = Number(match?.profileCompletionScore);
  if (Number.isFinite(n) && n >= 0) return Math.min(100, n);
  return 0;
}

/** Phone + email + Aadhaar checklist progress (0–3). Falls back from `verified`. */
export function verificationTaskCountOf(match) {
  const n = Number(match?.verificationTaskCount);
  if (Number.isFinite(n) && n >= 0) return Math.min(3, n);
  return match?.verified ? 3 : 0;
}

/**
 * Profile quality: completion (primary) → photo count → verification tasks.
 * Weights keep 100% completion ahead of any photo/task gap.
 */
export function scoreProfileQuality(match) {
  const completion = completionOf(match);
  const photos = photoCountOf(match);
  const tasks = verificationTaskCountOf(match);
  return completion * 10_000 + photos * 100 + tasks;
}

/** Personalized recommendation score (higher = earlier in For You). Prefs stay above quality. */
export function scoreForYou(match, { online = null } = {}) {
  const allowPresence = Boolean(match?.showLastSeen);
  let score = 0;
  if (match.verified) score += 45;
  if (allowPresence && online === true) score += 28;
  if (match.interestReceived && !match.interestSent) score += 90;
  if (!match.interestSent) score += 18;
  if (match.shortlisted) score += 8;
  if (allowPresence) {
    score += lastSeenBoost(match.lastSeenAt, [[1, 22], [7, 12], [21, 5]]);
  }
  return score;
}

/** Discover browse score — profile completeness first, then photos & verification. */
export function scoreDiscover(match) {
  return scoreProfileQuality(match);
}

/**
 * @param {'discover' | 'forYou' | 'Discover' | 'For You'} feed
 * @param {Array} matches eligible (already filtered for skipped etc.)
 * @param {(userId: string) => boolean|null} getOnlineStatus
 */
export function rankDiscoverFeed(feed, matches, getOnlineStatus) {
  const list = Array.isArray(matches) ? [...matches] : [];
  const mode = normalizeDiscoverFeed(feed);

  list.sort((a, b) => {
    if (mode === DISCOVER_FEED.FOR_YOU) {
      const aUser = a?.candidateUserId || a?.createdByUserId || a?.userId || null;
      const bUser = b?.candidateUserId || b?.createdByUserId || b?.userId || null;
      const aOnline = a?.showLastSeen && aUser && getOnlineStatus ? getOnlineStatus(aUser) : null;
      const bOnline = b?.showLastSeen && bUser && getOnlineStatus ? getOnlineStatus(bUser) : null;
      const prefDiff = scoreForYou(b, { online: bOnline }) - scoreForYou(a, { online: aOnline });
      if (prefDiff !== 0) return prefDiff;
    }

    const qualityDiff = scoreProfileQuality(b) - scoreProfileQuality(a);
    if (qualityDiff !== 0) return qualityDiff;
    return String(a?.name || '').localeCompare(String(b?.name || ''));
  });

  return list;
}
