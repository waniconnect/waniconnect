/**
 * Preference-fit helpers for Profile View.
 *
 * Builds Shaadi-style preference checklists (stated expectations + Profile Fit
 * criteria), shared-commonality chips, and partner-fit detection.
 * Kundali Milan lives in its own section.
 */
import { PARTNER_EXPECTATION_CATEGORIES } from '../../config/constants';

const norm = (v) => String(v ?? '').trim().toLowerCase();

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

// Soft expectation tags are display-only — not scored against profiles.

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

  const a = locationParts(me);
  const b = locationParts(them);
  if (a.country && b.country && a.country === b.country) {
    if (a.state && b.state && a.state === b.state) {
      if (a.city && b.city && a.city === b.city) {
        items.push({ id: 'common-city', text: 'Same city.' });
      } else {
        items.push({ id: 'common-state', text: 'Same state, different city.' });
      }
    }
  }

  return items;
}

/**
 * Shared lifestyle habits + hobbies between viewer and profile (browse-only matches).
 * @returns {{ lifestyleRows: Array, hobbyRows: Array }}
 */
export function buildLifestyleHobbyMatches(me, them) {
  if (!me || !them) {
    return { lifestyleRows: [], hobbyRows: [] };
  }

  const fields = [
    { id: 'ls-diet', label: 'Diet', key: 'diet' },
    { id: 'ls-exercise', label: 'Exercise', key: 'exercise' },
    { id: 'ls-smoking', label: 'Smoking', key: 'smoking' },
    { id: 'ls-drinking', label: 'Drinking', key: 'drinking' },
  ];

  const lifestyleRows = fields
    .map(({ id, label, key }) => {
      const theirs = String(them?.[key] ?? '').trim();
      const mine = String(me?.[key] ?? '').trim();
      if (!theirs || !mine) return null;
      if (norm(theirs) !== norm(mine)) return null;
      return {
        id,
        label,
        value: theirs,
        status: 'match',
        verifiable: true,
        group: 'lifestyle',
      };
    })
    .filter(Boolean);

  const theirHobbies = Array.isArray(them?.hobbies)
    ? them.hobbies.map((h) => String(h || '').trim()).filter(Boolean)
    : [];
  const myHobbySet = new Set(
    (Array.isArray(me?.hobbies) ? me.hobbies : [])
      .map((h) => norm(h))
      .filter(Boolean),
  );

  const hobbyRows = theirHobbies
    .filter((h) => myHobbySet.has(norm(h)))
    .map((h, i) => ({
      id: `hobby-${norm(h)}-${i}`,
      label: 'Hobby',
      value: h,
      status: 'match',
      verifiable: true,
      group: 'hobbies',
    }));

  return { lifestyleRows, hobbyRows };
}
