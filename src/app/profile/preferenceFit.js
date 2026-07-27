/**
 * Preference Fit — compare viewer biodata against another profile's structured
 * partnerPreferences (L2). Soft expectations tags are intentionally ignored.
 */

function num(v) {
  if (v == null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function asList(v) {
  if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean);
  if (v == null || v === '') return [];
  return [String(v).trim()].filter(Boolean);
}

function norm(v) {
  return String(v ?? '').trim().toLowerCase();
}

function ageFromDob(dob) {
  if (!dob) return null;
  const t = new Date(dob).getTime();
  if (Number.isNaN(t)) return null;
  return Math.floor((Date.now() - t) / (1000 * 60 * 60 * 24 * 365.25));
}

function heightCm(profile) {
  const raw = profile?.height;
  if (raw == null || raw === '') return null;
  const asNum = Number(raw);
  if (Number.isFinite(asNum)) return asNum;
  const m = String(raw).match(/(\d+)\s*'\s*(\d+)/);
  if (m) return Math.round((Number(m[1]) * 12 + Number(m[2])) * 2.54);
  return null;
}

function locationHaystack(profile) {
  const parts = [
    profile?.currentCity,
    profile?.currentCityOther,
    profile?.workCity,
    profile?.workCityOther,
    profile?.currentState,
    profile?.currentStateOther,
    profile?.workState,
    profile?.workStateOther,
    profile?.currentCountry,
    profile?.currentCountryOther,
  ];
  return parts.map(norm).filter(Boolean);
}

function educationHaystack(profile) {
  const list = Array.isArray(profile?.educations) ? profile.educations : [];
  return list.map((e) => norm(e?.level)).filter(Boolean);
}

/**
 * @returns {{ met: number, total: number, rows: Array<{ key: string, label: string, value: string, matched: boolean|null }> }}
 */
export function computePreferenceFit(viewerProfile, targetPartnerPreferences) {
  const prefs = targetPartnerPreferences && typeof targetPartnerPreferences === 'object'
    ? targetPartnerPreferences
    : null;
  if (!prefs) {
    return { met: 0, total: 0, rows: [] };
  }

  const rows = [];

  const ageMin = num(prefs.ageMin);
  const ageMax = num(prefs.ageMax);
  if (ageMin != null || ageMax != null) {
    const age = ageFromDob(viewerProfile?.candidateDateOfBirth || viewerProfile?.dateOfBirth);
    const label = [ageMin != null ? ageMin : null, ageMax != null ? ageMax : null]
      .filter((x) => x != null)
      .join(' – ');
    let matched = null;
    if (age != null) {
      matched = (ageMin == null || age >= ageMin) && (ageMax == null || age <= ageMax);
    }
    rows.push({ key: 'age', label: 'Age', value: label || 'Any', matched });
  }

  const heightMin = num(prefs.heightMin);
  const heightMax = num(prefs.heightMax);
  if (heightMin != null || heightMax != null) {
    const h = heightCm(viewerProfile);
    const label = [heightMin != null ? `${heightMin} cm` : null, heightMax != null ? `${heightMax} cm` : null]
      .filter(Boolean)
      .join(' – ');
    let matched = null;
    if (h != null) {
      matched = (heightMin == null || h >= heightMin) && (heightMax == null || h <= heightMax);
    }
    rows.push({ key: 'height', label: 'Height', value: label || 'Any', matched });
  }

  const marital = asList(prefs.marital);
  if (marital.length) {
    const theirs = norm(viewerProfile?.maritalStatus);
    const matched = theirs ? marital.some((m) => norm(m) === theirs) : null;
    rows.push({ key: 'marital', label: 'Marital status', value: marital.join(', '), matched });
  }

  const locations = asList(prefs.locations);
  if (locations.length) {
    const hay = locationHaystack(viewerProfile);
    const matched = hay.length
      ? locations.some((loc) => hay.some((h) => h.includes(norm(loc)) || norm(loc).includes(h)))
      : null;
    rows.push({ key: 'locations', label: 'Location', value: locations.join(', '), matched });
  }

  const countries = asList(prefs.countries);
  if (countries.length) {
    const hay = locationHaystack(viewerProfile);
    const matched = hay.length
      ? countries.some((c) => hay.some((h) => h.includes(norm(c)) || norm(c).includes(h)))
      : null;
    rows.push({ key: 'countries', label: 'Country', value: countries.join(', '), matched });
  }

  const education = asList(prefs.education);
  if (education.length) {
    const hay = educationHaystack(viewerProfile);
    const matched = hay.length
      ? education.some((e) => hay.some((h) => h.includes(norm(e)) || norm(e).includes(h)))
      : null;
    rows.push({ key: 'education', label: 'Education', value: education.join(', '), matched });
  }

  const diet = asList(prefs.diet);
  if (diet.length) {
    const theirs = norm(viewerProfile?.diet);
    const matched = theirs ? diet.some((d) => norm(d) === theirs) : null;
    rows.push({ key: 'diet', label: 'Diet', value: diet.join(', '), matched });
  }

  const gotra = asList(prefs.gotra);
  if (gotra.length) {
    const theirs = norm(viewerProfile?.gotra === 'Other' ? viewerProfile?.gotraOther : viewerProfile?.gotra);
    const matched = theirs ? gotra.some((g) => norm(g) === theirs) : null;
    rows.push({ key: 'gotra', label: 'Gotra', value: gotra.join(', '), matched });
  }

  const scored = rows.filter((r) => r.matched === true || r.matched === false);
  const met = scored.filter((r) => r.matched === true).length;
  return { met, total: scored.length, rows };
}

export function isPartnerPreferencesEmpty(prefs) {
  if (!prefs || typeof prefs !== 'object') return true;
  const keys = ['ageMin', 'ageMax', 'heightMin', 'heightMax', 'marital', 'locations', 'countries', 'education', 'diet', 'gotra'];
  return keys.every((k) => {
    const v = prefs[k];
    if (Array.isArray(v)) return v.length === 0;
    return v == null || v === '';
  });
}

export function sanitizePartnerPreferences(input) {
  if (input == null) return null;
  if (typeof input !== 'object') return null;
  const out = {};
  const ageMin = num(input.ageMin);
  const ageMax = num(input.ageMax);
  if (ageMin != null) out.ageMin = ageMin;
  if (ageMax != null) out.ageMax = ageMax;
  const heightMin = num(input.heightMin);
  const heightMax = num(input.heightMax);
  if (heightMin != null) out.heightMin = heightMin;
  if (heightMax != null) out.heightMax = heightMax;
  for (const key of ['marital', 'locations', 'countries', 'education', 'diet', 'gotra']) {
    const list = asList(input[key]);
    if (list.length) out[key] = list;
  }
  return isPartnerPreferencesEmpty(out) ? null : out;
}

export function discoveryFiltersToPartnerPreferences(filters) {
  if (!filters || typeof filters !== 'object') return null;
  return sanitizePartnerPreferences({
    ageMin: filters.ageMin,
    ageMax: filters.ageMax,
    heightMin: filters.heightMin,
    heightMax: filters.heightMax,
    marital: filters.marital,
    locations: filters.locations,
    countries: filters.countries,
    education: filters.education,
    diet: filters.diet,
    gotra: filters.gotra,
  });
}
