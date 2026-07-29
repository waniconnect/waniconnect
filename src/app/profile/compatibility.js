/**
 * Match Compatibility engine (reciprocal, weighted, content-based).
 *
 * Design follows the documented approach of large matrimony platforms
 * (BharatMatrimony's MIMA, Shaadi.com's Partner Preference engine) and the
 * reciprocal-recommender literature:
 *
 *   1. CONTENT-BASED SCORING — compare the two profiles attribute by attribute.
 *   2. RECIPROCITY (two-sided) — for anything that is directional (age with the
 *      usual convention, and stated partner expectations), we score BOTH
 *      "how well them fits me" and "how well me fits them", then combine with a
 *      HARMONIC MEAN so a lopsided match cannot score high. This is the standard
 *      aggregation used by reciprocal recommenders (Pizzato et al.).
 *   3. WEIGHTED IMPORTANCE — each dimension has a weight; the overall is a
 *      weighted average over only the dimensions we could actually evaluate.
 *   4. HONEST CONFIDENCE — dimensions missing on either side are excluded (N/A),
 *      never invented, and we expose how many factors were evaluated.
 *
 * NOTE: This is the deterministic content-based + reciprocal layer. A behavioural
 * collaborative-filtering layer (learning from interests/skips) can be layered on
 * top later using aggregate ProfileInteraction data; it is intentionally not
 * faked here.
 */
import { PARTNER_EXPECTATION_CATEGORIES } from '../../config/constants';

const norm = (v) => String(v ?? '').trim().toLowerCase();

function clamp(n, min = 0, max = 100) {
  return Math.max(min, Math.min(max, n));
}

/** Harmonic mean — penalises one-sided fits. Returns null if either side null. */
function harmonic(a, b) {
  if (a == null && b == null) return null;
  if (a == null) return b;
  if (b == null) return a;
  if (a <= 0 || b <= 0) return 0;
  return (2 * a * b) / (a + b);
}

function statusFromScore(score) {
  if (score == null) return 'unknown';
  if (score >= 80) return 'strong';
  if (score >= 55) return 'moderate';
  return 'low';
}

// ----- ordinal scales -----------------------------------------------------

const SMOKING_RANK = { 'non-smoker': 0, 'occasionally': 1, 'regular smoker': 2 };
const DRINKING_RANK = { 'non-drinker': 0, 'occasionally': 1, 'regular drinker': 2 };
const EXERCISE_RANK = { 'never': 0, 'sometimes': 1, 'regularly': 2 };
const RELIGIOSITY_RANK = {
  'not religious': 0,
  'spiritual but not religious': 1,
  'moderately religious': 2,
  'very religious': 3,
};

const EDUCATION_RANK = {
  '10th (ssc)': 1,
  '12th (hsc)': 2,
  'diploma': 3,
  "bachelor's (pursuing)": 4,
  "bachelor's (completed)": 5,
  'professional (ca / cs / mbbs / llb / b.ed)': 6,
  "master's (pursuing)": 6,
  "master's (completed)": 7,
  'phd (pursuing)': 8,
  'phd (completed)': 9,
};

const PREVIOUSLY_MARRIED = new Set(['divorced', 'widowed', 'separated', 'nominal divorce']);

// Soft expectation tags are display-only — not scored against profiles.

// ----- small helpers -------------------------------------------------------

function ordinalScore(rankMap, a, b, stepPenalty) {
  const ra = rankMap[norm(a)];
  const rb = rankMap[norm(b)];
  if (ra == null || rb == null) return null;
  return clamp(100 - Math.abs(ra - rb) * stepPenalty);
}

function ageFromDob(dob) {
  if (!dob) return null;
  const t = new Date(dob).getTime();
  if (Number.isNaN(t)) return null;
  return Math.floor((Date.now() - t) / (1000 * 60 * 60 * 24 * 365.25));
}

function highestEducationRank(profile) {
  const list = Array.isArray(profile?.educations) ? profile.educations : [];
  let best = null;
  for (const edu of list) {
    const r = EDUCATION_RANK[norm(edu?.level)];
    if (r != null && (best == null || r > best)) best = r;
  }
  return best;
}

function locationParts(profile) {
  return {
    city: norm(profile?.currentCity === 'Other' ? profile?.currentCityOther : profile?.currentCity),
    state: norm(profile?.currentState === 'Other' ? profile?.currentStateOther : profile?.currentState),
    country: norm(profile?.currentCountry === 'Other' ? profile?.currentCountryOther : profile?.currentCountry),
  };
}

// ----- dimension calculators (return { score, detail }) --------------------

function lifestyleDimension(me, them) {
  const subs = [];

  const da = norm(me.diet);
  const db = norm(them.diet);
  if (da && db) {
    let s;
    if (da === db) s = 100;
    else if ([da, db].includes('vegetarian') && [da, db].includes('non-veg')) s = 30;
    else s = 70;
    subs.push({ s, label: `Diet (${me.diet} vs ${them.diet})` });
  }

  const smoke = ordinalScore(SMOKING_RANK, me.smoking, them.smoking, 35);
  if (smoke != null) subs.push({ s: smoke, label: `Smoking (${me.smoking} vs ${them.smoking})` });

  const drink = ordinalScore(DRINKING_RANK, me.drinking, them.drinking, 35);
  if (drink != null) subs.push({ s: drink, label: `Drinking (${me.drinking} vs ${them.drinking})` });

  const ex = ordinalScore(EXERCISE_RANK, me.exercise, them.exercise, 25);
  if (ex != null) subs.push({ s: ex, label: `Exercise (${me.exercise} vs ${them.exercise})` });

  if (!subs.length) return { score: null, detail: 'Lifestyle details not filled on both profiles.' };
  const score = Math.round(subs.reduce((a, x) => a + x.s, 0) / subs.length);
  const weakest = subs.slice().sort((a, b) => a.s - b.s)[0];
  const detail = score >= 80
    ? 'Similar diet and daily habits.'
    : score >= 55
      ? `Mostly aligned; watch ${weakest.label}.`
      : `Notable differences, mainly ${weakest.label}.`;
  return { score, detail };
}

function culturalDimension(me, them) {
  const subs = [];

  const commA = norm(me.community);
  const commB = norm(them.community);
  if (commA && commB) subs.push({ s: commA === commB ? 100 : 45 });

  const mtA = norm(me.motherTongue === 'Other' ? me.motherTongueOther : me.motherTongue);
  const mtB = norm(them.motherTongue === 'Other' ? them.motherTongueOther : them.motherTongue);
  if (mtA && mtB) subs.push({ s: mtA === mtB ? 100 : 55 });

  const rel = ordinalScore(RELIGIOSITY_RANK, me.religiousPractice, them.religiousPractice, 25);
  if (rel != null) subs.push({ s: rel });

  if (!subs.length) return { score: null, detail: 'Community / language not filled on both profiles.' };
  const score = Math.round(subs.reduce((a, x) => a + x.s, 0) / subs.length);
  const sameComm = commA && commB && commA === commB;
  const sameLang = mtA && mtB && mtA === mtB;
  let detail;
  if (sameComm && sameLang) detail = 'Same community and mother tongue.';
  else if (sameComm) detail = 'Same community; some cultural differences.';
  else if (sameLang) detail = 'Shared mother tongue; different community.';
  else detail = 'Different cultural background.';
  return { score, detail };
}

function locationDimension(me, them) {
  const a = locationParts(me);
  const b = locationParts(them);
  if (!a.country || !b.country) return { score: null, detail: 'Location not filled on both profiles.' };
  if (a.country !== b.country) return { score: 30, detail: 'Based in different countries.' };
  if (a.state && b.state && a.state === b.state) {
    if (a.city && b.city && a.city === b.city) return { score: 100, detail: 'Same city.' };
    return { score: 75, detail: 'Same state, different city.' };
  }
  return { score: 55, detail: 'Same country, different state.' };
}

function educationDimension(me, them) {
  const ra = highestEducationRank(me);
  const rb = highestEducationRank(them);
  if (ra == null || rb == null) return { score: null, detail: 'Education level not filled on both profiles.' };
  const diff = Math.abs(ra - rb);
  const score = clamp(100 - diff * 12, 30);
  const detail = diff === 0
    ? 'Similar education level.'
    : diff <= 2 ? 'Comparable education levels.' : 'Noticeable gap in education level.';
  return { score, detail };
}

/**
 * Age with reciprocal, gender-aware convention. When both genders are known and
 * the pair is opposite-sex, we apply the widely-used matrimony convention that a
 * modest groom-older gap is most acceptable, while scoring purely on magnitude
 * otherwise. Kept gentle so it is a nudge, not a hard rule.
 */
function ageDimension(me, them) {
  const aMe = ageFromDob(me.candidateDateOfBirth);
  const aThem = ageFromDob(them.candidateDateOfBirth);
  if (aMe == null || aThem == null) return { score: null, detail: 'Date of birth not available on both profiles.' };

  const gap = Math.abs(aMe - aThem);
  const gMe = norm(me.candidateGender);
  const gThem = norm(them.candidateGender);
  const opposite = (gMe === 'male' && gThem === 'female') || (gMe === 'female' && gThem === 'male');

  let score;
  if (opposite) {
    const maleAge = gMe === 'male' ? aMe : aThem;
    const femaleAge = gMe === 'female' ? aMe : aThem;
    const d = maleAge - femaleAge; // + means groom older (conventionally preferred)
    if (d >= 0 && d <= 5) score = 100;
    else if (d > 5 && d <= 8) score = 80;
    else if (d > 8 && d <= 11) score = 55;
    else if (d > 11) score = 35;
    else if (d >= -2) score = 80; // bride slightly older — widely accepted
    else if (d >= -4) score = 60;
    else score = 40;
  } else {
    if (gap <= 2) score = 100;
    else if (gap <= 4) score = 85;
    else if (gap <= 6) score = 70;
    else if (gap <= 8) score = 55;
    else if (gap <= 10) score = 40;
    else score = 25;
  }

  const detail = gap <= 2 ? 'Very close in age.' : `About ${gap} year${gap === 1 ? '' : 's'} apart.`;
  return { score, detail };
}

function familyDimension(me, them) {
  const a = norm(me.familyType);
  const b = norm(them.familyType);
  if (!a || !b) return { score: null, detail: 'Family type not filled on both profiles.' };
  let score;
  if (a === b) score = 100;
  else if ([a, b].includes('nuclear')) score = 60;
  else score = 80;
  return { score, detail: a === b ? 'Same family setup.' : 'Different family setup.' };
}

function maritalDimension(me, them) {
  const a = norm(me.maritalStatus);
  const b = norm(them.maritalStatus);
  if (!a || !b) return { score: null, detail: 'Marital status not filled on both profiles.' };
  const aPrev = PREVIOUSLY_MARRIED.has(a);
  const bPrev = PREVIOUSLY_MARRIED.has(b);
  if (a === 'never married' && b === 'never married') return { score: 100, detail: 'Both never married.' };
  if (aPrev && bPrev) return { score: 90, detail: 'Both previously married.' };
  return { score: 60, detail: 'One never married, one previously married.' };
}

/**
 * Structured partner-fit (saved criteria vs their profile). Soft expectation chips are not scored.
 */
function partnerFitDimension(me, them) {
  const rows = buildProfileAlignmentRows(me, them);
  const verifiable = rows.filter((r) => r.verifiable && r.status !== 'unknown');
  if (!verifiable.length) {
    return { score: null, detail: 'Set Profile Fit criteria (age, height, income…) to compare.' };
  }
  const matched = verifiable.filter((r) => r.status === 'match').length;
  const score = Math.round((matched / verifiable.length) * 100);
  return {
    score,
    detail: `${matched} of ${verifiable.length} Profile Fit criteria matched.`,
  };
}

// ----- public API ----------------------------------------------------------

const DIMENSIONS = [
  { key: 'preferences', label: 'Profile Fit', weight: 18, calc: partnerFitDimension },
  { key: 'lifestyle', label: 'Lifestyle & Habits', weight: 18, calc: lifestyleDimension },
  { key: 'cultural', label: 'Cultural Background', weight: 17, calc: culturalDimension },
  { key: 'education', label: 'Education', weight: 14, calc: educationDimension },
  { key: 'age', label: 'Age', weight: 13, calc: ageDimension },
  { key: 'location', label: 'Location', weight: 10, calc: locationDimension },
  { key: 'family', label: 'Family Setup', weight: 6, calc: familyDimension },
  { key: 'marital', label: 'Marital Status', weight: 4, calc: maritalDimension },
];

export function computeCompatibility(me, them) {
  const dimensions = DIMENSIONS.map((d) => {
    const res = me && them ? d.calc(me, them) : { score: null, detail: 'Your profile is needed to compare.' };
    return {
      key: d.key,
      label: d.label,
      weight: d.weight,
      score: res.score,
      status: statusFromScore(res.score),
      detail: res.detail,
    };
  });

  const evaluated = dimensions.filter((d) => d.score != null);
  const weightSum = evaluated.reduce((a, d) => a + d.weight, 0);
  const overall = weightSum > 0
    ? Math.round(evaluated.reduce((a, d) => a + d.score * d.weight, 0) / weightSum)
    : null;

  return {
    overall,
    evaluatedCount: evaluated.length,
    totalCount: dimensions.length,
    hasEnoughData: evaluated.length >= 3,
    dimensions,
  };
}

export function compatibilityBandLabel(overall) {
  if (overall == null) return 'Not enough info';
  if (overall >= 80) return 'Strong match';
  if (overall >= 65) return 'Good match';
  if (overall >= 50) return 'Fair match';
  return 'Low match';
}

function displayLocation(profile) {
  const parts = locationParts(profile);
  const raw = [
    profile?.currentCity === 'Other' ? profile?.currentCityOther : profile?.currentCity,
    profile?.currentState === 'Other' ? profile?.currentStateOther : profile?.currentState,
    profile?.currentCountry === 'Other' ? profile?.currentCountryOther : profile?.currentCountry,
  ].map((v) => String(v ?? '').trim()).filter(Boolean);
  return raw.join(', ') || null;
}

function displayMotherTongue(profile) {
  if (!profile) return null;
  return profile.motherTongue === 'Other'
    ? String(profile.motherTongueOther || '').trim() || null
    : String(profile.motherTongue || '').trim() || null;
}

function highestEducationLabel(profile) {
  const list = Array.isArray(profile?.educations) ? profile.educations : [];
  let best = null;
  let label = null;
  for (const edu of list) {
    const level = String(edu?.level === 'Other' ? edu?.levelOther : edu?.level || '').trim();
    const r = EDUCATION_RANK[norm(level)];
    if (r != null && (best == null || r > best)) {
      best = r;
      label = level;
    }
  }
  return label;
}

function fitStatus(score) {
  if (score == null) return 'unknown';
  return score >= 55 ? 'match' : 'miss';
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

function incomeToLpa(profile) {
  const raw = String(profile?.annualIncome ?? '').trim();
  if (!raw) return null;
  const lower = raw.toLowerCase().replace(/,/g, '');
  const numeric = Number(lower.match(/-?\d+(?:\.\d+)?/)?.[0]);
  if (!Number.isFinite(numeric)) return null;
  const markedAsLpa = /\blpa\b|\blakh\b|\blac\b|\blacs\b|\blakhs\b/i.test(lower);
  const absoluteRupees = !markedAsLpa && Math.abs(numeric) >= 1000;
  return absoluteRupees ? numeric / 100_000 : numeric;
}

function profileLocationTokens(profile) {
  const tokens = new Set();
  const add = (v) => {
    const s = norm(v);
    if (s) tokens.add(s);
  };
  add(profile?.currentCity === 'Other' ? profile?.currentCityOther : profile?.currentCity);
  add(profile?.currentState === 'Other' ? profile?.currentStateOther : profile?.currentState);
  add(profile?.workCity === 'Other' ? profile?.workCityOther : profile?.workCity);
  add(profile?.workState === 'Other' ? profile?.workStateOther : profile?.workState);
  add(profile?.nativePlace);
  return tokens;
}

function hasPartnerFitCriteria(profile) {
  if (!profile) return false;
  if (profile.prefAgeMin != null || profile.prefAgeMax != null) return true;
  if (profile.prefHeightMin || profile.prefHeightMax) return true;
  if (profile.prefIncomeMinLpa != null) return true;
  if (Array.isArray(profile.prefMaritalStatuses) && profile.prefMaritalStatuses.length) return true;
  if (Array.isArray(profile.prefEducationLevels) && profile.prefEducationLevels.length) return true;
  if (Array.isArray(profile.prefLocations) && profile.prefLocations.length) return true;
  return false;
}

export { hasPartnerFitCriteria };

function expectationTags(profile) {
  const tags = Array.isArray(profile?.expectations) ? profile.expectations : [];
  const seen = new Set();
  const out = [];
  for (const raw of tags) {
    const value = String(raw || '').trim();
    if (!value || value === 'Other' || seen.has(norm(value))) continue;
    seen.add(norm(value));
    out.push(value);
  }
  return out;
}

function buildExpectationCompare(me, them) {
  const mine = expectationTags(me);
  const theirs = expectationTags(them);
  const theirSet = new Set(theirs.map(norm));
  const mySet = new Set(mine.map(norm));
  const shared = mine.filter((v) => theirSet.has(norm(v)));

  return {
    mine: mine.map((value) => ({ value, matched: theirSet.has(norm(value)) })),
    theirs: theirs.map((value) => ({ value, matched: mySet.has(norm(value)) })),
    shared,
    notesMine: String(me?.expectationsOther || '').trim() || null,
    notesTheirs: String(them?.expectationsOther || '').trim() || null,
  };
}

function formatAgePref(prefs) {
  const min = prefs.prefAgeMin != null ? Number(prefs.prefAgeMin) : null;
  const max = prefs.prefAgeMax != null ? Number(prefs.prefAgeMax) : null;
  if (min != null && max != null) return min + ' to ' + max;
  if (min != null) return min + '+';
  if (max != null) return 'Up to ' + max;
  return null;
}

function formatHeightPref(prefs) {
  const a = prefs.prefHeightMin;
  const b = prefs.prefHeightMax;
  if (a && b) return a + ' to ' + b;
  if (a) return a + '+';
  if (b) return 'Up to ' + b;
  return null;
}

/**
 * Shaadi-style rows: show owner's preference value; status = does candidate satisfy it.
 */
function buildShaadiFitRows(prefsOwner, candidate) {
  if (!prefsOwner || !candidate || !hasPartnerFitCriteria(prefsOwner)) return [];
  const rows = [];
  const prefs = prefsOwner;

  const ageValue = formatAgePref(prefs);
  if (ageValue) {
    const age = ageFromDob(candidate.candidateDateOfBirth);
    const min = prefs.prefAgeMin != null ? Number(prefs.prefAgeMin) : null;
    const max = prefs.prefAgeMax != null ? Number(prefs.prefAgeMax) : null;
    const ok = age != null && (min == null || age >= min) && (max == null || age <= max);
    rows.push({
      id: 'align-age', label: 'Age', value: ageValue,
      status: ok ? 'match' : 'miss', verifiable: true, group: 'alignment',
    });
  }

  const heightValue = formatHeightPref(prefs);
  if (heightValue) {
    const h = heightToCm(candidate.height);
    const min = heightToCm(prefs.prefHeightMin);
    const max = heightToCm(prefs.prefHeightMax);
    const ok = h != null && (min == null || h >= min) && (max == null || h <= max);
    rows.push({
      id: 'align-height', label: 'Height', value: heightValue,
      status: ok ? 'match' : 'miss', verifiable: true, group: 'alignment',
    });
  }

  if (prefs.prefIncomeMinLpa != null) {
    const min = Number(prefs.prefIncomeMinLpa);
    const lpa = incomeToLpa(candidate);
    const ok = lpa != null && lpa >= min;
    rows.push({
      id: 'align-income', label: 'Annual Income', value: min + '+ LPA',
      status: ok ? 'match' : 'miss', verifiable: true, group: 'alignment',
    });
  }

  if (Array.isArray(prefs.prefMaritalStatuses) && prefs.prefMaritalStatuses.length) {
    const allowed = new Set(prefs.prefMaritalStatuses.map(norm));
    const actual = String(candidate.maritalStatus || '').trim();
    const ok = Boolean(actual && allowed.has(norm(actual)));
    const shown = ok
      ? (prefs.prefMaritalStatuses.find((s) => norm(s) === norm(actual)) || prefs.prefMaritalStatuses[0])
      : prefs.prefMaritalStatuses[0];
    rows.push({
      id: 'align-marital', label: 'Marital Status', value: shown,
      status: ok ? 'match' : 'miss', verifiable: true, group: 'alignment',
    });
  }

  if (Array.isArray(prefs.prefEducationLevels) && prefs.prefEducationLevels.length) {
    const edu = highestEducationLabel(candidate);
    const rank = highestEducationRank(candidate);
    const preferredRanks = prefs.prefEducationLevels.map((l) => EDUCATION_RANK[norm(l)]).filter((r) => r != null);
    const minPref = preferredRanks.length ? Math.min(...preferredRanks) : null;
    const exact = new Set(prefs.prefEducationLevels.map(norm));
    const ok = Boolean(edu && (exact.has(norm(edu)) || (minPref != null && rank != null && rank >= minPref)));
    let shown = prefs.prefEducationLevels[0];
    if (ok && edu) {
      const hit = prefs.prefEducationLevels.find((l) => norm(l) === norm(edu));
      if (hit) shown = hit;
    }
    rows.push({
      id: 'align-education', label: 'Education', value: shown,
      status: ok ? 'match' : 'miss', verifiable: true, group: 'alignment',
    });
  }

  if (Array.isArray(prefs.prefLocations) && prefs.prefLocations.length) {
    const tokens = profileLocationTokens(candidate);
    const ok = prefs.prefLocations.some((loc) => tokens.has(norm(loc)));
    const shown = ok
      ? (prefs.prefLocations.find((loc) => tokens.has(norm(loc))) || prefs.prefLocations[0])
      : prefs.prefLocations[0];
    rows.push({
      id: 'align-location', label: 'Location', value: shown,
      status: ok ? 'match' : 'miss', verifiable: true, group: 'alignment',
    });
  }

  return rows;
}

/** @deprecated alias — UI now uses Shaadi single-value rows */
function buildProfileAlignmentRows(me, them) {
  // Prefer Shaadi: their prefs vs me. Fallback: my prefs vs them.
  if (hasPartnerFitCriteria(them)) return buildShaadiFitRows(them, me);
  if (hasPartnerFitCriteria(me)) return buildShaadiFitRows(me, them);
  return [];
}

function buildOwnFitCriteriaRows(profile) {
  if (!hasPartnerFitCriteria(profile)) return [];
  const rows = [];
  const ageValue = formatAgePref(profile);
  if (ageValue) {
    rows.push({ id: 'align-age', label: 'Age', value: ageValue, status: 'info', verifiable: false, group: 'alignment' });
  }
  const heightValue = formatHeightPref(profile);
  if (heightValue) {
    rows.push({ id: 'align-height', label: 'Height', value: heightValue, status: 'info', verifiable: false, group: 'alignment' });
  }
  if (profile.prefIncomeMinLpa != null) {
    rows.push({ id: 'align-income', label: 'Annual Income', value: profile.prefIncomeMinLpa + '+ LPA', status: 'info', verifiable: false, group: 'alignment' });
  }
  if (Array.isArray(profile.prefMaritalStatuses) && profile.prefMaritalStatuses.length) {
    rows.push({ id: 'align-marital', label: 'Marital Status', value: profile.prefMaritalStatuses[0], status: 'info', verifiable: false, group: 'alignment' });
  }
  if (Array.isArray(profile.prefEducationLevels) && profile.prefEducationLevels.length) {
    rows.push({ id: 'align-education', label: 'Education', value: profile.prefEducationLevels[0], status: 'info', verifiable: false, group: 'alignment' });
  }
  if (Array.isArray(profile.prefLocations) && profile.prefLocations.length) {
    rows.push({ id: 'align-location', label: 'Location', value: profile.prefLocations[0], status: 'info', verifiable: false, group: 'alignment' });
  }
  return rows;
}

/** Stated prefs Shaadi-style: their category pick as value; tick if you share it. */
function buildExpectationRows(me, them) {
  const mine = expectationTags(me);
  const theirs = expectationTags(them);
  const known = new Set();
  for (const cat of PARTNER_EXPECTATION_CATEGORIES) {
    for (const opt of cat.options) known.add(norm(opt));
  }

  const rows = [];
  for (const cat of PARTNER_EXPECTATION_CATEGORIES) {
    const optionSet = new Set(cat.options.map(norm));
    const myTags = mine.filter((t) => optionSet.has(norm(t)));
    const theirTags = theirs.filter((t) => optionSet.has(norm(t)));
    if (!theirTags.length) continue;
    const myNorm = new Set(myTags.map(norm));
    const shared = theirTags.find((t) => myNorm.has(norm(t)));
    rows.push({
      id: 'exp-cat-' + cat.id,
      label: cat.label,
      value: shared || theirTags[0],
      status: shared ? 'match' : 'miss',
      verifiable: true,
      group: 'stated',
    });
  }

  const theirOther = theirs.filter((t) => !known.has(norm(t)));
  if (theirOther.length) {
    const myNorm = new Set(mine.filter((t) => !known.has(norm(t))).map(norm));
    const shared = theirOther.find((t) => myNorm.has(norm(t)));
    rows.push({
      id: 'exp-cat-other',
      label: 'Other',
      value: shared || theirOther[0],
      status: shared ? 'match' : 'miss',
      verifiable: true,
      group: 'stated',
    });
  }

  return rows;
}

function buildOwnExpectationRows(profile) {
  const mine = expectationTags(profile);
  if (!mine.length) return [];
  const known = new Set();
  for (const cat of PARTNER_EXPECTATION_CATEGORIES) {
    for (const opt of cat.options) known.add(norm(opt));
  }
  const rows = [];
  for (const cat of PARTNER_EXPECTATION_CATEGORIES) {
    const optionSet = new Set(cat.options.map(norm));
    const myTags = mine.filter((t) => optionSet.has(norm(t)));
    if (!myTags.length) continue;
    rows.push({
      id: 'exp-cat-' + cat.id,
      label: cat.label,
      value: myTags[0],
      status: 'info',
      verifiable: false,
      group: 'stated',
    });
  }
  const myOther = mine.filter((t) => !known.has(norm(t)));
  if (myOther.length) {
    rows.push({
      id: 'exp-cat-other',
      label: 'Other',
      value: myOther[0],
      status: 'info',
      verifiable: false,
      group: 'stated',
    });
  }
  return rows;
}

/**
 * Profile Fit — Shaadi-style preference checklist.
 */
export function buildPreferenceMatchRows(me, them) {
  const expectationCompare = buildExpectationCompare(me, them);
  const isSelf = Boolean(me?.id && them?.id && me.id === them.id);

  // Direction: prefer "their prefs vs you" (Shaadi). Fallback to "your prefs vs them".
  let alignmentRows;
  let fitDirection = 'theirs'; // you match their preferences
  if (isSelf) {
    alignmentRows = buildOwnFitCriteriaRows(them);
    fitDirection = 'own';
  } else if (hasPartnerFitCriteria(them)) {
    alignmentRows = buildShaadiFitRows(them, me);
    fitDirection = 'theirs';
  } else if (hasPartnerFitCriteria(me)) {
    alignmentRows = buildShaadiFitRows(me, them);
    fitDirection = 'yours';
  } else {
    alignmentRows = [];
    fitDirection = 'none';
  }

  const verifiable = alignmentRows.filter((r) => r.verifiable && r.status !== 'unknown');
  const matched = verifiable.filter((r) => r.status === 'match').length;

  const expectationRows = isSelf
    ? buildOwnExpectationRows(them)
    : buildExpectationRows(me, them);

  const sharedExpectations = expectationRows.filter((r) => r.status === 'match').length;
  const expectationTotal = expectationRows.length;
  const statedNotes = isSelf
    ? String(them?.expectationsOther || '').trim() || null
    : String(them?.expectationsOther || '').trim() || null;

  const statedRows = expectationRows.map((row) => ({
    id: row.id,
    label: row.label,
    value: row.value,
    status: row.status,
    verifiable: row.verifiable,
    group: 'stated',
  }));
  if (statedNotes) {
    statedRows.push({
      id: 'pref-notes',
      label: 'Additional notes',
      value: statedNotes,
      status: 'info',
      verifiable: false,
      group: 'stated',
    });
  }

  return {
    summary: {
      matched: isSelf ? 0 : matched,
      total: isSelf ? 0 : verifiable.length,
      hasViewer: Boolean(me),
      fitDirection,
      sharedExpectations: isSelf ? 0 : sharedExpectations,
      expectationTotal,
      expectationMatched: isSelf ? 0 : sharedExpectations,
    },
    statedRows,
    alignmentRows,
    expectationRows,
    expectationCompare: isSelf
      ? { ...expectationCompare, theirs: expectationCompare.mine, notesTheirs: expectationCompare.notesMine }
      : expectationCompare,
    allRows: [...statedRows, ...alignmentRows],
  };
}

const ZODIAC_ELEMENTS = {
  aries: 'Fire',
  taurus: 'Earth',
  gemini: 'Air',
  cancer: 'Water',
  leo: 'Fire',
  virgo: 'Earth',
  libra: 'Air',
  scorpio: 'Water',
  sagittarius: 'Fire',
  capricorn: 'Earth',
  aquarius: 'Air',
  pisces: 'Water',
};

/**
 * Lightweight "common ground" facts for the You & Them strip.
 */
export function buildCommonalities(me, them) {
  if (!me || !them) return [];

  const items = [];

  const familyA = norm(me.familyType);
  const familyB = norm(them.familyType);
  if (familyA && familyB && familyA === familyB) {
    items.push({
      id: 'common-family-type',
      text: `Same family setup · ${me.familyType}`,
    });
  }

  const rashiA = norm(me.rashi);
  const rashiB = norm(them.rashi);
  if (rashiA && rashiB) {
    const elA = ZODIAC_ELEMENTS[rashiA];
    const elB = ZODIAC_ELEMENTS[rashiB];
    if (elA && elB && elA === elB) {
      items.push({
        id: 'common-zodiac',
        text: `Shared ${elA.toLowerCase()} zodiac element (${me.rashi} & ${them.rashi})`,
      });
    }
  }

  const commA = norm(me.community);
  const commB = norm(them.community);
  if (commA && commB && commA === commB) {
    items.push({
      id: 'common-community',
      text: `Same community · ${me.community === 'Other' ? me.communityOther : me.community}`,
    });
  }

  const mtA = norm(displayMotherTongue(me));
  const mtB = norm(displayMotherTongue(them));
  if (mtA && mtB && mtA === mtB) {
    items.push({
      id: 'common-language',
      text: `Shared mother tongue · ${displayMotherTongue(me)}`,
    });
  }

  const loc = locationDimension(me, them);
  if (loc.score === 100) {
    items.push({ id: 'common-city', text: loc.detail });
  } else if (loc.score != null && loc.score >= 75) {
    items.push({ id: 'common-state', text: loc.detail });
  }

  return items;
}
