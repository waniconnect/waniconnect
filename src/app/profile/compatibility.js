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

// Which expectation tags we can objectively verify against a profile, and how.
// Tags that describe unverifiable personality (Homely, Traditional, Caring…) are
// intentionally excluded rather than guessed.
const EXPECTATION_CHECKS = {
  'graduate': (p) => highestEducationRank(p) != null && highestEducationRank(p) >= 5,
  'educated': (p) => highestEducationRank(p) != null && highestEducationRank(p) >= 5,
  'post graduate': (p) => highestEducationRank(p) != null && highestEducationRank(p) >= 7,
  'highly educated': (p) => highestEducationRank(p) != null && highestEducationRank(p) >= 7,
  'job oriented': (p) => isWorking(p),
  'career-oriented': (p) => isWorking(p),
};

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

function isWorking(profile) {
  return ['employed', 'business owner', 'self-employed'].includes(norm(profile?.employmentStatus));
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
 * Reciprocal partner-preference (expectations) fit.
 * viewerFit  = how many of `me`'s verifiable expectations `them` satisfies.
 * targetFit  = how many of `them`'s verifiable expectations `me` satisfies.
 * Combined with a harmonic mean so both sides' stated wishes must be met.
 */
function preferenceDimension(me, them) {
  const sideFit = (wants, candidate) => {
    const tags = Array.isArray(wants) ? wants.map(norm) : [];
    const checkable = tags.filter((t) => EXPECTATION_CHECKS[t]);
    if (!checkable.length) return { score: null, met: 0, total: 0 };
    let met = 0;
    for (const t of checkable) if (EXPECTATION_CHECKS[t](candidate)) met += 1;
    return { score: Math.round((met / checkable.length) * 100), met, total: checkable.length };
  };

  const mine = sideFit(me.expectations, them);
  const theirs = sideFit(them.expectations, me);
  const score = harmonic(mine.score, theirs.score);
  if (score == null) return { score: null, detail: 'No verifiable partner preferences stated.' };

  const score100 = Math.round(score);
  let detail;
  if (mine.score != null && theirs.score != null) {
    detail = `They meet ${mine.met}/${mine.total} of your stated preferences; you meet ${theirs.met}/${theirs.total} of theirs.`;
  } else if (mine.score != null) {
    detail = `They meet ${mine.met}/${mine.total} of your stated preferences.`;
  } else {
    detail = `You meet ${theirs.met}/${theirs.total} of their stated preferences.`;
  }
  return { score: score100, detail };
}

// ----- public API ----------------------------------------------------------

const DIMENSIONS = [
  { key: 'preferences', label: 'Partner Preferences', weight: 18, calc: preferenceDimension },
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

function buildStatedPreferenceRows(them, me) {
  const tags = Array.isArray(them?.expectations) ? them.expectations : [];
  const seen = new Set();
  const rows = [];

  for (const raw of tags) {
    const value = String(raw || '').trim();
    if (!value || value === 'Other' || seen.has(norm(value))) continue;
    seen.add(norm(value));
    const checker = EXPECTATION_CHECKS[norm(value)];
    if (checker) {
      rows.push({
        id: `pref-${norm(value)}`,
        label: 'Stated preference',
        value,
        status: me && checker(me) ? 'match' : me ? 'miss' : 'unknown',
        verifiable: true,
        group: 'stated',
      });
    } else {
      rows.push({
        id: `pref-${norm(value)}`,
        label: 'Stated preference',
        value,
        status: 'info',
        verifiable: false,
        group: 'stated',
      });
    }
  }

  const notes = String(them?.expectationsOther || '').trim();
  if (notes) {
    rows.push({
      id: 'pref-notes',
      label: 'Additional notes',
      value: notes,
      status: 'info',
      verifiable: false,
      group: 'stated',
    });
  }

  return rows;
}

function buildProfileAlignmentRows(me, them) {
  if (!me || !them) return [];

  const rows = [];

  const age = ageDimension(me, them);
  const aThem = ageFromDob(them.candidateDateOfBirth);
  if (age.score != null && aThem != null) {
    rows.push({
      id: 'align-age',
      label: 'Age',
      value: `${aThem} years`,
      status: fitStatus(age.score),
      verifiable: true,
      group: 'alignment',
    });
  }

  const marital = maritalDimension(me, them);
  if (marital.score != null && them.maritalStatus) {
    rows.push({
      id: 'align-marital',
      label: 'Marital status',
      value: String(them.maritalStatus).trim(),
      status: fitStatus(marital.score),
      verifiable: true,
      group: 'alignment',
    });
  }

  const commA = norm(me.community);
  const commB = norm(them.community);
  if (commA && commB) {
    rows.push({
      id: 'align-community',
      label: 'Community',
      value: them.community === 'Other' ? (them.communityOther || 'Other') : them.community,
      status: commA === commB ? 'match' : 'miss',
      verifiable: true,
      group: 'alignment',
    });
  }

  const mtA = norm(displayMotherTongue(me));
  const mtB = norm(displayMotherTongue(them));
  if (mtA && mtB) {
    rows.push({
      id: 'align-mother-tongue',
      label: 'Mother tongue',
      value: displayMotherTongue(them),
      status: mtA === mtB ? 'match' : 'miss',
      verifiable: true,
      group: 'alignment',
    });
  }

  const loc = locationDimension(me, them);
  const locLabel = displayLocation(them);
  if (loc.score != null && locLabel) {
    rows.push({
      id: 'align-location',
      label: 'Location',
      value: locLabel,
      status: fitStatus(loc.score),
      verifiable: true,
      group: 'alignment',
    });
  }

  const edu = educationDimension(me, them);
  const eduLabel = highestEducationLabel(them);
  if (edu.score != null && eduLabel) {
    rows.push({
      id: 'align-education',
      label: 'Education',
      value: eduLabel,
      status: fitStatus(edu.score),
      verifiable: true,
      group: 'alignment',
    });
  }

  return rows;
}

/**
 * Shaadi-style preference rows: their stated expectations + profile alignment checks.
 * @returns {{ summary: { matched: number, total: number, hasViewer: boolean }, statedRows: object[], alignmentRows: object[], allRows: object[] }}
 */
export function buildPreferenceMatchRows(me, them) {
  const statedRows = buildStatedPreferenceRows(them, me);
  const alignmentRows = buildProfileAlignmentRows(me, them);
  const verifiable = [...statedRows, ...alignmentRows].filter((r) => r.verifiable);
  const matched = verifiable.filter((r) => r.status === 'match').length;

  return {
    summary: {
      matched,
      total: verifiable.length,
      hasViewer: Boolean(me),
    },
    statedRows,
    alignmentRows,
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
