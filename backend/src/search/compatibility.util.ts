/**
 * Match Compatibility engine (backend) — single source of truth.
 *
 * This mirrors the frontend engine at `src/app/profile/compatibility.js` EXACTLY
 * (same dimensions, weights, and scoring rules) so that the score shown on
 * search cards, the home page, and the profile view are always identical.
 *
 * Approach: content-based + reciprocal (two-sided, harmonic mean) + weighted
 * importance, following the documented methodology of large matrimony platforms.
 * Missing data on either side is excluded (never invented).
 */

export interface CompatProfile {
  community?: string | null;
  motherTongue?: string | null;
  motherTongueOther?: string | null;
  religiousPractice?: string | null;
  diet?: string | null;
  smoking?: string | null;
  drinking?: string | null;
  exercise?: string | null;
  familyType?: string | null;
  maritalStatus?: string | null;
  currentCity?: string | null;
  currentCityOther?: string | null;
  currentState?: string | null;
  currentStateOther?: string | null;
  currentCountry?: string | null;
  currentCountryOther?: string | null;
  candidateDateOfBirth?: Date | string | null;
  candidateGender?: string | null;
  employmentStatus?: string | null;
  expectations?: string[] | null;
  educations?: Array<{ level?: string | null }> | null;
}

const norm = (v: unknown): string => String(v ?? '').trim().toLowerCase();

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

function harmonic(a: number | null, b: number | null): number | null {
  if (a == null && b == null) return null;
  if (a == null) return b;
  if (b == null) return a;
  if (a <= 0 || b <= 0) return 0;
  return (2 * a * b) / (a + b);
}

const SMOKING_RANK: Record<string, number> = { 'non-smoker': 0, occasionally: 1, 'regular smoker': 2 };
const DRINKING_RANK: Record<string, number> = { 'non-drinker': 0, occasionally: 1, 'regular drinker': 2 };
const EXERCISE_RANK: Record<string, number> = { never: 0, sometimes: 1, regularly: 2 };
const RELIGIOSITY_RANK: Record<string, number> = {
  'not religious': 0,
  'spiritual but not religious': 1,
  'moderately religious': 2,
  'very religious': 3,
};
const EDUCATION_RANK: Record<string, number> = {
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
const PREVIOUSLY_MARRIED = new Set(['divorced', 'widowed', 'separated', 'nominal divorce']);

const EXPECTATION_CHECKS: Record<string, (p: CompatProfile) => boolean> = {
  graduate: (p) => rankEdu(p) != null && (rankEdu(p) as number) >= 5,
  educated: (p) => rankEdu(p) != null && (rankEdu(p) as number) >= 5,
  'post graduate': (p) => rankEdu(p) != null && (rankEdu(p) as number) >= 7,
  'highly educated': (p) => rankEdu(p) != null && (rankEdu(p) as number) >= 7,
  'job oriented': (p) => isWorking(p),
  'career-oriented': (p) => isWorking(p),
};

function ordinalScore(rankMap: Record<string, number>, a: unknown, b: unknown, stepPenalty: number): number | null {
  const ra = rankMap[norm(a)];
  const rb = rankMap[norm(b)];
  if (ra == null || rb == null) return null;
  return clamp(100 - Math.abs(ra - rb) * stepPenalty);
}

function ageFromDob(dob: Date | string | null | undefined): number | null {
  if (!dob) return null;
  const t = new Date(dob).getTime();
  if (Number.isNaN(t)) return null;
  return Math.floor((Date.now() - t) / (1000 * 60 * 60 * 24 * 365.25));
}

function rankEdu(profile: CompatProfile): number | null {
  const list = Array.isArray(profile?.educations) ? profile.educations : [];
  let best: number | null = null;
  for (const edu of list) {
    const r = EDUCATION_RANK[norm(edu?.level)];
    if (r != null && (best == null || r > best)) best = r;
  }
  return best;
}

function isWorking(profile: CompatProfile): boolean {
  return ['employed', 'business owner', 'self-employed'].includes(norm(profile?.employmentStatus));
}

function locationParts(p: CompatProfile) {
  return {
    city: norm(p?.currentCity === 'Other' ? p?.currentCityOther : p?.currentCity),
    state: norm(p?.currentState === 'Other' ? p?.currentStateOther : p?.currentState),
    country: norm(p?.currentCountry === 'Other' ? p?.currentCountryOther : p?.currentCountry),
  };
}

type DimResult = { score: number | null };

function lifestyleDim(me: CompatProfile, them: CompatProfile): DimResult {
  const subs: number[] = [];
  const da = norm(me.diet);
  const db = norm(them.diet);
  if (da && db) {
    if (da === db) subs.push(100);
    else if ([da, db].includes('vegetarian') && [da, db].includes('non-veg')) subs.push(30);
    else subs.push(70);
  }
  const smoke = ordinalScore(SMOKING_RANK, me.smoking, them.smoking, 35);
  if (smoke != null) subs.push(smoke);
  const drink = ordinalScore(DRINKING_RANK, me.drinking, them.drinking, 35);
  if (drink != null) subs.push(drink);
  const ex = ordinalScore(EXERCISE_RANK, me.exercise, them.exercise, 25);
  if (ex != null) subs.push(ex);
  if (!subs.length) return { score: null };
  return { score: Math.round(subs.reduce((a, x) => a + x, 0) / subs.length) };
}

function culturalDim(me: CompatProfile, them: CompatProfile): DimResult {
  const subs: number[] = [];
  const commA = norm(me.community);
  const commB = norm(them.community);
  if (commA && commB) subs.push(commA === commB ? 100 : 45);
  const mtA = norm(me.motherTongue === 'Other' ? me.motherTongueOther : me.motherTongue);
  const mtB = norm(them.motherTongue === 'Other' ? them.motherTongueOther : them.motherTongue);
  if (mtA && mtB) subs.push(mtA === mtB ? 100 : 55);
  const rel = ordinalScore(RELIGIOSITY_RANK, me.religiousPractice, them.religiousPractice, 25);
  if (rel != null) subs.push(rel);
  if (!subs.length) return { score: null };
  return { score: Math.round(subs.reduce((a, x) => a + x, 0) / subs.length) };
}

function locationDim(me: CompatProfile, them: CompatProfile): DimResult {
  const a = locationParts(me);
  const b = locationParts(them);
  if (!a.country || !b.country) return { score: null };
  if (a.country !== b.country) return { score: 30 };
  if (a.state && b.state && a.state === b.state) {
    if (a.city && b.city && a.city === b.city) return { score: 100 };
    return { score: 75 };
  }
  return { score: 55 };
}

function educationDim(me: CompatProfile, them: CompatProfile): DimResult {
  const ra = rankEdu(me);
  const rb = rankEdu(them);
  if (ra == null || rb == null) return { score: null };
  return { score: clamp(100 - Math.abs(ra - rb) * 12, 30) };
}

function ageDim(me: CompatProfile, them: CompatProfile): DimResult {
  const aMe = ageFromDob(me.candidateDateOfBirth);
  const aThem = ageFromDob(them.candidateDateOfBirth);
  if (aMe == null || aThem == null) return { score: null };
  const gap = Math.abs(aMe - aThem);
  const gMe = norm(me.candidateGender);
  const gThem = norm(them.candidateGender);
  const opposite = (gMe === 'male' && gThem === 'female') || (gMe === 'female' && gThem === 'male');
  let score: number;
  if (opposite) {
    const maleAge = gMe === 'male' ? aMe : aThem;
    const femaleAge = gMe === 'female' ? aMe : aThem;
    const d = maleAge - femaleAge;
    if (d >= 0 && d <= 5) score = 100;
    else if (d > 5 && d <= 8) score = 80;
    else if (d > 8 && d <= 11) score = 55;
    else if (d > 11) score = 35;
    else if (d >= -2) score = 80;
    else if (d >= -4) score = 60;
    else score = 40;
  } else if (gap <= 2) score = 100;
  else if (gap <= 4) score = 85;
  else if (gap <= 6) score = 70;
  else if (gap <= 8) score = 55;
  else if (gap <= 10) score = 40;
  else score = 25;
  return { score };
}

function familyDim(me: CompatProfile, them: CompatProfile): DimResult {
  const a = norm(me.familyType);
  const b = norm(them.familyType);
  if (!a || !b) return { score: null };
  if (a === b) return { score: 100 };
  if ([a, b].includes('nuclear')) return { score: 60 };
  return { score: 80 };
}

function maritalDim(me: CompatProfile, them: CompatProfile): DimResult {
  const a = norm(me.maritalStatus);
  const b = norm(them.maritalStatus);
  if (!a || !b) return { score: null };
  const aPrev = PREVIOUSLY_MARRIED.has(a);
  const bPrev = PREVIOUSLY_MARRIED.has(b);
  if (a === 'never married' && b === 'never married') return { score: 100 };
  if (aPrev && bPrev) return { score: 90 };
  return { score: 60 };
}

function preferenceDim(me: CompatProfile, them: CompatProfile): DimResult {
  const sideFit = (wants: string[] | null | undefined, candidate: CompatProfile): number | null => {
    const tags = Array.isArray(wants) ? wants.map(norm) : [];
    const checkable = tags.filter((t) => EXPECTATION_CHECKS[t]);
    if (!checkable.length) return null;
    let met = 0;
    for (const t of checkable) if (EXPECTATION_CHECKS[t](candidate)) met += 1;
    return Math.round((met / checkable.length) * 100);
  };
  const mine = sideFit(me.expectations, them);
  const theirs = sideFit(them.expectations, me);
  const score = harmonic(mine, theirs);
  if (score == null) return { score: null };
  return { score: Math.round(score) };
}

const DIMENSIONS: Array<{ weight: number; calc: (me: CompatProfile, them: CompatProfile) => DimResult }> = [
  { weight: 18, calc: preferenceDim },
  { weight: 18, calc: lifestyleDim },
  { weight: 17, calc: culturalDim },
  { weight: 14, calc: educationDim },
  { weight: 13, calc: ageDim },
  { weight: 10, calc: locationDim },
  { weight: 6, calc: familyDim },
  { weight: 4, calc: maritalDim },
];

/**
 * Returns the overall weighted compatibility (0–100) or null when fewer than the
 * minimum comparable factors exist.
 */
export function computeCompatibilityOverall(
  me: CompatProfile | null,
  them: CompatProfile | null,
): number | null {
  if (!me || !them) return null;
  const evaluated = DIMENSIONS.map((d) => ({ weight: d.weight, score: d.calc(me, them).score })).filter(
    (d) => d.score != null,
  ) as Array<{ weight: number; score: number }>;
  const weightSum = evaluated.reduce((a, d) => a + d.weight, 0);
  if (weightSum <= 0) return null;
  return Math.round(evaluated.reduce((a, d) => a + d.score * d.weight, 0) / weightSum);
}
