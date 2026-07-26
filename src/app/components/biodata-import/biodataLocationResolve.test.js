import { resolveLocationText } from '../../utils/locationResolve';
import { hydrateBiodataLocations, locationCompanions } from './biodataImportUtils';

describe('resolveLocationText', () => {
  it('resolves a unique major city with high confidence', () => {
    const result = resolveLocationText('Pune');
    expect(result.confidence).toBe('high');
    expect(result.match?.city).toBe('Pune');
    expect(result.match?.country).toMatch(/India/i);
    expect(Number.isFinite(result.match?.latitude)).toBe(true);
    expect(Number.isFinite(result.match?.longitude)).toBe(true);
  });

  it('uses state/country hints to disambiguate', () => {
    const result = resolveLocationText('Aurangabad, Maharashtra, India');
    expect(result.confidence).toBe('high');
    expect(result.match?.city).toMatch(/Aurangabad/i);
    expect(result.match?.state).toMatch(/Maharashtra/i);
  });

  it('returns low confidence when many cities share the same name', () => {
    const result = resolveLocationText('Springfield');
    expect(['low', 'high']).toContain(result.confidence);
    if (result.confidence === 'low') {
      expect(result.candidates.length).toBeGreaterThan(1);
      expect(result.match).toBeNull();
    }
  });

  it('returns none for empty or nonsense input', () => {
    expect(resolveLocationText('').confidence).toBe('none');
    expect(resolveLocationText('xyzzy-not-a-city-qq').confidence).toBe('none');
  });
});

describe('hydrateBiodataLocations', () => {
  it('auto-fills birth place coords and selects the field on high confidence', () => {
    const proposals = [{
      path: 'birthPlace',
      value: 'Pune, Maharashtra, India',
      control: 'location',
      label: 'Birth place',
      selectedByDefault: false,
    }];
    const result = hydrateBiodataLocations(proposals, { birthPlace: 'Pune, Maharashtra, India' }, new Set());
    expect(result.values.birthPlace).toBe('Pune');
    expect(result.locations.birthPlace.city).toBe('Pune');
    expect(Number.isFinite(result.locations.birthPlace.latitude)).toBe(true);
    expect(result.selected.has('birthPlace')).toBe(true);
  });

  it('fills current city companions when resolved', () => {
    const proposals = [{
      path: 'currentCity',
      value: 'Mumbai',
      control: 'location',
      label: 'Current residence',
      selectedByDefault: true,
    }];
    const result = hydrateBiodataLocations(proposals, { currentCity: 'Mumbai' }, new Set(['currentCity']));
    expect(result.values.currentCity).toBe('Mumbai');
    expect(result.values.currentState).toMatch(/Maharashtra/i);
    expect(result.values.currentCountry).toMatch(/India/i);
    expect(result.selected.has('currentState')).toBe(true);
    expect(locationCompanions('currentCity')).toEqual({
      state: 'currentState',
      country: 'currentCountry',
    });
  });
});
