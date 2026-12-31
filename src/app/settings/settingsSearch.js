/**
 * Settings search helpers. Matching is label/keyword based so the same
 * catalog works in English and Marathi.
 */

export function normalizeSettingsQuery(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function filterSettingsSearch(items, query) {
  const q = normalizeSettingsQuery(query);
  if (!q) return [];
  return (Array.isArray(items) ? items : []).filter((item) => {
    const haystack = [item?.label, item?.sublabel, item?.sectionLabel, ...(item?.keywords || [])]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function settingsSearchHref(item) {
  if (!item?.section) return '/settings';
  const params = new URLSearchParams();
  params.set('section', item.section);
  if (item.focus) params.set('focus', item.focus);
  return `/settings?${params.toString()}`;
}

export function getSpeechRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}
