import { resolveLocationText } from '../../utils/locationResolve';

export function groupBiodataProposals(proposals = []) {
  const groups = new Map();
  for (const proposal of proposals) {
    const rows = groups.get(proposal.section) || [];
    rows.push(proposal);
    groups.set(proposal.section, rows);
  }
  return [...groups.entries()].sort(([a], [b]) => a - b);
}

export function locationCompanions(path) {
  if (path === 'currentCity') {
    return {
      state: 'currentState',
      country: 'currentCountry',
      latitude: 'currentLatitude',
      longitude: 'currentLongitude',
    };
  }
  if (path === 'workCity') {
    return {
      state: 'workState',
      country: 'workCountry',
      latitude: 'workLatitude',
      longitude: 'workLongitude',
    };
  }
  if (path === 'birthPlace') return {};
  if (path.endsWith('.collegeCity')) {
    return { state: path.replace(/collegeCity$/, 'collegeState'), country: path.replace(/collegeCity$/, 'collegeCountry') };
  }
  if (path.endsWith('.workCity')) {
    return { state: path.replace(/workCity$/, 'workState'), country: path.replace(/workCity$/, 'workCountry') };
  }
  return {};
}

/**
 * Auto-resolve location proposals to canonical city rows (async; uses DB catalog).
 * High-confidence matches fill values + locations and are selected
 * (including birthPlace). Low-confidence matches stay for manual confirm.
 */
export async function hydrateBiodataLocations(proposals = [], values = {}, selected = new Set()) {
  const nextValues = { ...values };
  const nextSelected = new Set(selected);
  const locations = {};

  for (const proposal of proposals) {
    if (proposal.control !== 'location') continue;
    const raw = String(nextValues[proposal.path] ?? proposal.value ?? '').trim();
    if (!raw) continue;

    const resolved = await resolveLocationText(raw);
    if (resolved.confidence !== 'high' || !resolved.match) continue;

    const match = resolved.match;
    nextValues[proposal.path] = match.city;
    locations[proposal.path] = match;

    const companions = locationCompanions(proposal.path);
    if (companions.state) {
      nextValues[companions.state] = match.state;
      nextSelected.add(companions.state);
    }
    if (companions.country) {
      nextValues[companions.country] = match.country;
      nextSelected.add(companions.country);
    }
    if (companions.latitude && Number.isFinite(match.latitude)) {
      nextValues[companions.latitude] = match.latitude;
    }
    if (companions.longitude && Number.isFinite(match.longitude)) {
      nextValues[companions.longitude] = match.longitude;
    }
    nextSelected.add(proposal.path);
  }

  return { values: nextValues, selected: nextSelected, locations };
}

function isLateHonorific(text = '') {
  const trimmed = String(text || '').trim();
  // Do not rely on \\b after कै — Devanagari is non-word in JS, so \\b never matches.
  return /(?:^|[\s:.\-–—])(?:कै\.?|Late\.?|Lt\.?)/i.test(trimmed)
    || /^कै\.?/.test(trimmed)
    || /^late\.?$/i.test(trimmed);
}

function deceasedPathForNamePath(namePath) {
  if (/spouseName$/.test(namePath)) return namePath.replace(/spouseName$/, 'spouseIsDeceased');
  if (/filName$/.test(namePath)) return namePath.replace(/filName$/, 'filIsDeceased');
  if (/Name$/.test(namePath)) return namePath.replace(/Name$/, 'IsDeceased');
  if (/\.name$/.test(namePath)) return namePath.replace(/\.name$/, '.isDeceased');
  return null;
}

/** Late./कै. on a name source sets isDeceased; other honorifics are ignored (stripped from names upstream). */
export function hydrateFamilyTitlesFromNames(proposals = [], values = {}, selected = new Set()) {
  const nextValues = { ...values };
  const nextSelected = new Set(selected);

  for (const proposal of proposals) {
    if (!/(?:Name|\.name)$/.test(proposal.path)) continue;
    const deceasedPath = deceasedPathForNamePath(proposal.path);
    if (!deceasedPath) continue;
    const lateFromName = isLateHonorific(`${proposal.sourceText || ''} ${proposal.value || ''}`);
    const lateFromTitle = isLateHonorific(nextValues[proposal.path.replace(/Name$/, 'Title').replace(/\.name$/, '.title')] || '');
    if (!lateFromName && !lateFromTitle) continue;
    nextValues[deceasedPath] = true;
    if (nextSelected.has(proposal.path) || proposal.selectedByDefault) {
      nextSelected.add(deceasedPath);
    }
  }

  // Drop any leftover honorific title values from review state.
  for (const key of Object.keys(nextValues)) {
    if (/(Title|\.title|\.spouseTitle|\.filTitle)$/.test(key)) {
      delete nextValues[key];
      nextSelected.delete(key);
    }
  }

  return { values: nextValues, selected: nextSelected };
}

export function getDefaultBiodataSelections(proposals = []) {
  // Family-only import UX: do not auto-select Personal (1) or Career (2) fields.
  return new Set(
    proposals
      .filter((proposal) => (
        proposal.selectedByDefault
        && (
          proposal.section === 3
          || /^(father|mother|paternalGrand|maternalGrand|siblings\[|relatives\[|addresses\[|familyType$)/.test(proposal.path)
        )
      ))
      .map((proposal) => proposal.path),
  );
}

export function toggleBiodataSelection(previous, path) {
  const next = new Set(previous);
  if (next.has(path)) next.delete(path);
  else next.add(path);
  return next;
}
