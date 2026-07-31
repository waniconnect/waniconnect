import { useEffect, useState } from 'react';
import { LocationSelect } from './LocationSelect';

const LOCATION_STRING_SUFFIXES = ['City', 'CityOther', 'State', 'StateOther', 'Country', 'CountryOther'];
const LOCATION_COORD_SUFFIXES = ['Latitude', 'Longitude'];
const LOCATION_SUFFIXES = [...LOCATION_STRING_SUFFIXES, ...LOCATION_COORD_SUFFIXES];

/** Shared helpers for remote work location labeling / profile captions. */

export function isRemoteWorkType(workType) {
  const value = String(workType || '');
  return value.includes('Work from Home') || value.includes('Remote');
}

export function hasLocationCity(source = {}, prefix = 'work') {
  const city = source[`${prefix}City`];
  const cityOther = source[`${prefix}CityOther`];
  if (city === 'Other') return Boolean(String(cityOther || '').trim());
  return Boolean(String(city || '').trim());
}

export function locationBundlesEqual(a = {}, aPrefix = 'work', b = {}, bPrefix = 'current') {
  const stringsMatch = LOCATION_STRING_SUFFIXES.every(
    (suffix) => String(a[`${aPrefix}${suffix}`] || '') === String(b[`${bPrefix}${suffix}`] || ''),
  );
  if (!stringsMatch) return false;
  return LOCATION_COORD_SUFFIXES.every((suffix) => {
    const left = a[`${aPrefix}${suffix}`];
    const right = b[`${bPrefix}${suffix}`];
    if (Number.isFinite(left) && Number.isFinite(right)) return Number(left) === Number(right);
    return !Number.isFinite(left) && !Number.isFinite(right);
  });
}

export function copyLocationBundle(from = {}, fromPrefix, onChange, toPrefix) {
  for (const suffix of LOCATION_STRING_SUFFIXES) {
    onChange(`${toPrefix}${suffix}`, from[`${fromPrefix}${suffix}`] || '');
  }
  for (const suffix of LOCATION_COORD_SUFFIXES) {
    const value = from[`${fromPrefix}${suffix}`];
    onChange(`${toPrefix}${suffix}`, Number.isFinite(value) ? value : null);
  }
}

/**
 * Work location + optional living city.
 * Checkbox defaults on: living city drives work city.
 * Unticked: ask for current city living in + separate work city.
 */
export function WorkLocationWithSameResidence({
  workType,
  workSource,
  workPrefix = 'work',
  currentSource,
  onWorkChange,
  onCurrentChange,
  label,
  remoteHint,
  className = '',
}) {
  const remote = isRemoteWorkType(workType);
  const [sameAsLiving, setSameAsLiving] = useState(true);

  useEffect(() => {
    if (!sameAsLiving || !onCurrentChange) return;
    copyLocationBundle(currentSource, 'current', onWorkChange, workPrefix);
  }, [
    sameAsLiving,
    currentSource?.currentCity,
    currentSource?.currentCityOther,
    currentSource?.currentState,
    currentSource?.currentStateOther,
    currentSource?.currentCountry,
    currentSource?.currentCountryOther,
    workPrefix,
  ]);

  const workLabel = label
    || (remote ? 'Works from (city)' : 'Work Location');
  const hint = remoteHint
    || (remote ? 'Your city while remote — not the company headquarters.' : null);

  const handleCurrentChange = (field, value) => {
    onCurrentChange?.(field, value);
    if (sameAsLiving) {
      const suffix = field.replace(/^current/, '');
      onWorkChange(`${workPrefix}${suffix}`, value);
    }
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <label className="flex items-start gap-2.5 cursor-pointer select-none">
        <input
          type="checkbox"
          className="mt-0.5 w-4 h-4 accent-[#6B1428]"
          checked={sameAsLiving}
          onChange={(e) => setSameAsLiving(e.target.checked)}
        />
        <span className="text-sm text-[#374151] dark:text-muted-foreground">
          Same as current city you&apos;re living in
        </span>
      </label>

      {sameAsLiving ? (
        <div>
          <label className="block text-sm font-medium text-[#374151] dark:text-muted-foreground mb-1.5">
            Current city you&apos;re living in
          </label>
          <LocationSelect
            prefix="current"
            values={currentSource}
            onChange={handleCurrentChange}
            placeholder="e.g. Pune"
          />
          <p className="text-[11px] text-[#9CA3AF] mt-1">
            Also used as your {remote ? 'works-from' : 'work'} city
          </p>
        </div>
      ) : (
        <>
          <div>
            <label className="block text-sm font-medium text-[#374151] dark:text-muted-foreground mb-1.5">
              Current city you&apos;re living in
            </label>
            <LocationSelect
              prefix="current"
              values={currentSource}
              onChange={onCurrentChange}
              placeholder="e.g. Pune"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#374151] dark:text-muted-foreground mb-1.5">
              {workLabel}
            </label>
            <LocationSelect
              prefix={workPrefix}
              values={workSource}
              onChange={onWorkChange}
              placeholder="Add work city"
            />
            {hint ? (
              <p className="text-[11px] text-[#9CA3AF] mt-1">{hint}</p>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
