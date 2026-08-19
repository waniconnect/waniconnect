const STORAGE_PREFIX = 'wani_community_saved_filters';

export const EMPTY_COMMUNITY_FILTERS = {
  scope: 'mine',
  genderFilter: '',
  maritalFilter: '',
  communityFilter: '',
  completionFilter: 'all',
  originManagerId: '',
  search: '',
};

export function communityFiltersStorageKey(userId) {
  return `${STORAGE_PREFIX}_${userId || 'anon'}`;
}

export function loadCommunityFilterPresets(userId) {
  try {
    const raw = localStorage.getItem(communityFiltersStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCommunityFilterPresets(userId, presets) {
  try {
    localStorage.setItem(
      communityFiltersStorageKey(userId),
      JSON.stringify(Array.isArray(presets) ? presets.slice(0, 20) : []),
    );
  } catch {
    // ignore quota errors
  }
}

export function summarizeCommunityFilters(filters) {
  const parts = [];
  if (filters.scope && filters.scope !== 'mine') parts.push(filters.scope);
  if (filters.genderFilter) parts.push(filters.genderFilter);
  if (filters.maritalFilter) parts.push(filters.maritalFilter);
  if (filters.communityFilter) parts.push(filters.communityFilter);
  if (filters.completionFilter && filters.completionFilter !== 'all') {
    parts.push(`${filters.completionFilter} completion`);
  }
  if (filters.search?.trim()) parts.push(`"${filters.search.trim().slice(0, 24)}"`);
  return parts.join(' · ') || 'Custom filter';
}

export function upsertCommunityFilterPreset(userId, name, filters) {
  const presets = loadCommunityFilterPresets(userId);
  const fingerprint = JSON.stringify(filters);
  const existingIdx = presets.findIndex((p) => p.fingerprint === fingerprint);
  const entry = {
    id: existingIdx >= 0 ? presets[existingIdx].id : `cf-${Date.now()}`,
    name: name.trim() || summarizeCommunityFilters(filters),
    filters,
    fingerprint,
    updatedAt: new Date().toISOString(),
  };
  const next = existingIdx >= 0
    ? presets.map((p, i) => (i === existingIdx ? entry : p))
    : [entry, ...presets];
  saveCommunityFilterPresets(userId, next);
  return entry;
}

export function deleteCommunityFilterPreset(userId, id) {
  const next = loadCommunityFilterPresets(userId).filter((p) => p.id !== id);
  saveCommunityFilterPresets(userId, next);
  return next;
}
