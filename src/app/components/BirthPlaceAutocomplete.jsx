import { CityAutocomplete } from './CityAutocomplete';

export function BirthPlaceAutocomplete({
  value = '',
  onChange,
  placeholder = 'Type at least 3 characters, e.g. Pune',
}) {
  return (
    <CityAutocomplete
      value={value}
      placeholder={placeholder}
      ariaLabel="Search birth place"
      onSelect={(city) => onChange({
        birthPlace: city.label,
        birthLatitude: Number.isFinite(city.latitude) ? city.latitude : null,
        birthLongitude: Number.isFinite(city.longitude) ? city.longitude : null,
      })}
      onClear={() => onChange({ birthPlace: '', birthLatitude: null, birthLongitude: null })}
    />
  );
}
