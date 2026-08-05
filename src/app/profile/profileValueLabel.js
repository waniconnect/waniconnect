/**
 * Map stored profile catalog values → localized display labels.
 * Free-text / unknown values fall back to the raw string.
 */
export function profileValueLabel(t, group, value, options = {}) {
  const raw = value == null ? '' : String(value).trim();
  if (!raw) return options.empty != null ? options.empty : '';
  if (typeof t !== 'function') return raw;
  const key = `profileView.values.${group}.${raw}`;
  const translated = t(key, { defaultValue: raw });
  if (!translated || translated === key) return raw;
  return translated;
}

/** Map a list of stored values (chips, hobbies). */
export function profileValueLabels(t, group, values, options = {}) {
  if (!Array.isArray(values)) return [];
  return values
    .map((v) => profileValueLabel(t, group, v, options))
    .filter(Boolean);
}
