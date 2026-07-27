import { useMemo, useState } from 'react';
import { sanitizePartnerPreferences } from './preferenceFit';

const inputCls =
  'w-full min-h-[44px] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] bg-white dark:bg-[#1c1f2e] px-3 text-sm text-[#1A1A1A] dark:text-[#e8e9f3]';

/**
 * PWA-friendly editor for structured public partner preferences (L2).
 */
export function PartnerPreferencesEditor({
  value = null,
  onChange,
  maritalOptions = [],
  dietOptions = [],
  educationOptions = [],
  gotraOptions = [],
}) {
  const prefs = value && typeof value === 'object' ? value : {};
  const [locationDraft, setLocationDraft] = useState('');

  const setField = (key, next) => {
    onChange?.(sanitizePartnerPreferences({ ...prefs, [key]: next }));
  };

  const toggleInList = (key, option) => {
    const list = Array.isArray(prefs[key]) ? [...prefs[key]] : [];
    const i = list.findIndex((x) => String(x).toLowerCase() === String(option).toLowerCase());
    if (i >= 0) list.splice(i, 1);
    else list.push(option);
    setField(key, list);
  };

  const locations = Array.isArray(prefs.locations) ? prefs.locations : [];

  const chips = useMemo(
    () => [
      { key: 'marital', label: 'Marital status', options: maritalOptions },
      { key: 'diet', label: 'Diet', options: dietOptions },
      { key: 'education', label: 'Education', options: educationOptions },
      { key: 'gotra', label: 'Gotra', options: gotraOptions },
    ],
    [maritalOptions, dietOptions, educationOptions, gotraOptions],
  );

  return (
    <div className="space-y-4" data-partner-preferences-editor>
      <div>
        <p className="text-sm font-semibold text-[#4A0D1C] dark:text-[#E8D5A3] mb-1">Partner preferences</p>
        <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8] mb-3">
          Public criteria others can check against. Soft “Looking for” tags stay separate.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-[#6B7280] mb-1 block">Age min</label>
          <input
            type="number"
            min={18}
            max={80}
            className={inputCls}
            value={prefs.ageMin ?? ''}
            onChange={(e) => setField('ageMin', e.target.value)}
            placeholder="e.g. 24"
          />
        </div>
        <div>
          <label className="text-xs text-[#6B7280] mb-1 block">Age max</label>
          <input
            type="number"
            min={18}
            max={80}
            className={inputCls}
            value={prefs.ageMax ?? ''}
            onChange={(e) => setField('ageMax', e.target.value)}
            placeholder="e.g. 32"
          />
        </div>
        <div>
          <label className="text-xs text-[#6B7280] mb-1 block">Height min (cm)</label>
          <input
            type="number"
            min={120}
            max={220}
            className={inputCls}
            value={prefs.heightMin ?? ''}
            onChange={(e) => setField('heightMin', e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs text-[#6B7280] mb-1 block">Height max (cm)</label>
          <input
            type="number"
            min={120}
            max={220}
            className={inputCls}
            value={prefs.heightMax ?? ''}
            onChange={(e) => setField('heightMax', e.target.value)}
          />
        </div>
      </div>

      <div>
        <label className="text-xs text-[#6B7280] mb-1 block">Preferred cities / areas</label>
        <div className="flex gap-2">
          <input
            className={inputCls}
            value={locationDraft}
            onChange={(e) => setLocationDraft(e.target.value)}
            placeholder="Add a city"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                const next = locationDraft.trim();
                if (!next) return;
                setField('locations', [...locations, next]);
                setLocationDraft('');
              }
            }}
          />
          <button
            type="button"
            className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-white flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #6B1428, #8B2540)' }}
            onClick={() => {
              const next = locationDraft.trim();
              if (!next) return;
              setField('locations', [...locations, next]);
              setLocationDraft('');
            }}
          >
            Add
          </button>
        </div>
        {locations.length ? (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {locations.map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setField('locations', locations.filter((x) => x !== loc))}
                className="rounded-full bg-[#FDF8F3] dark:bg-[#252a3f] border border-[#E8DDD4] dark:border-[#2d3148] px-2.5 py-1 text-xs"
              >
                {loc} ×
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {chips.map((group) => (
        <div key={group.key}>
          <p className="text-xs text-[#6B7280] mb-1.5">{group.label}</p>
          <div className="flex flex-wrap gap-1.5">
            {(group.options || []).slice(0, 24).map((opt) => {
              const selected = (prefs[group.key] || []).some(
                (x) => String(x).toLowerCase() === String(opt).toLowerCase(),
              );
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleInList(group.key, opt)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                    selected
                      ? 'bg-[#6B1428] text-white border-[#6B1428]'
                      : 'bg-white dark:bg-[#1c1f2e] text-[#4B5563] dark:text-[#9CA3AF] border-[#E5E7EB] dark:border-[#2d3148]'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
