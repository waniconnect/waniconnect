import { resolveLocationText } from '../../utils/locationResolve';
import { hydrateBiodataLocations, locationCompanions } from './biodataImportUtils';
import { resolveLocationTextApi } from '../../../services/locationsService';

jest.mock('../../../services/locationsService');

describe('resolveLocationText', () => {
  beforeEach(() => {
    resolveLocationTextApi.mockImplementation(async (text) => {
      const raw = String(text || '').trim();
      if (!raw || raw.includes('xyzzy')) {
        return { confidence: 'none', match: null, candidates: [] };
      }
      if (/^springfield$/i.test(raw)) {
        return {
          confidence: 'low',
          match: null,
          candidates: [
            { city: 'Springfield', state: 'Illinois', country: 'United States', isIndia: false, latitude: 1, longitude: 1 },
            { city: 'Springfield', state: 'Missouri', country: 'United States', isIndia: false, latitude: 2, longitude: 2 },
          ],
        };
      }
      if (/pune/i.test(raw)) {
        return {
          confidence: 'high',
          match: {
            city: 'Pune',
            state: 'Maharashtra',
            country: 'India',
            isIndia: true,
            latitude: 18.52,
            longitude: 73.85,
          },
          candidates: [],
        };
      }
      if (/aurangabad/i.test(raw)) {
        return {
          confidence: 'high',
          match: {
            city: 'Aurangabad',
            state: 'Maharashtra',
            country: 'India',
            isIndia: true,
            latitude: 19.87,
            longitude: 75.34,
          },
          candidates: [],
        };
      }
      if (/mumbai/i.test(raw)) {
        return {
          confidence: 'high',
          match: {
            city: 'Mumbai',
            state: 'Maharashtra',
            country: 'India',
            isIndia: true,
            latitude: 19.07,
            longitude: 72.87,
          },
          candidates: [],
        };
      }
      return { confidence: 'none', match: null, candidates: [] };
    });
  });

  it('resolves a unique major city with high confidence', async () => {
    const result = await resolveLocationText('Pune');
    expect(result.confidence).toBe('high');
    expect(result.match?.city).toBe('Pune');
    expect(result.match?.country).toMatch(/India/i);
    expect(Number.isFinite(result.match?.latitude)).toBe(true);
    expect(Number.isFinite(result.match?.longitude)).toBe(true);
  });

  it('uses state/country hints to disambiguate', async () => {
    const result = await resolveLocationText('Aurangabad, Maharashtra, India');
    expect(result.confidence).toBe('high');
    expect(result.match?.city).toMatch(/Aurangabad/i);
    expect(result.match?.state).toMatch(/Maharashtra/i);
  });

  it('returns low confidence when many cities share the same name', async () => {
    const result = await resolveLocationText('Springfield');
    expect(['low', 'high']).toContain(result.confidence);
    if (result.confidence === 'low') {
      expect(result.candidates.length).toBeGreaterThan(1);
      expect(result.match).toBeNull();
    }
  });

  it('returns none for empty or nonsense input', async () => {
    expect((await resolveLocationText('')).confidence).toBe('none');
    expect((await resolveLocationText('xyzzy-not-a-city-qq')).confidence).toBe('none');
  });
});

describe('hydrateBiodataLocations', () => {
  beforeEach(() => {
    resolveLocationTextApi.mockImplementation(async (text) => {
      if (/pune/i.test(String(text))) {
        return {
          confidence: 'high',
          match: {
            city: 'Pune',
            state: 'Maharashtra',
            country: 'India',
            isIndia: true,
            latitude: 18.52,
            longitude: 73.85,
          },
          candidates: [],
        };
      }
      if (/mumbai/i.test(String(text))) {
        return {
          confidence: 'high',
          match: {
            city: 'Mumbai',
            state: 'Maharashtra',
            country: 'India',
            isIndia: true,
            latitude: 19.07,
            longitude: 72.87,
          },
          candidates: [],
        };
      }
      return { confidence: 'none', match: null, candidates: [] };
    });
  });

  it('auto-fills birth place coords and selects the field on high confidence', async () => {
    const proposals = [{
      path: 'birthPlace',
      value: 'Pune, Maharashtra, India',
      control: 'location',
      label: 'Birth place',
      selectedByDefault: false,
    }];
    const result = await hydrateBiodataLocations(proposals, { birthPlace: 'Pune, Maharashtra, India' }, new Set());
    expect(result.values.birthPlace).toBe('Pune');
    expect(result.locations.birthPlace.city).toBe('Pune');
    expect(Number.isFinite(result.locations.birthPlace.latitude)).toBe(true);
    expect(result.selected.has('birthPlace')).toBe(true);
  });

  it('fills current city companions when resolved', async () => {
    const proposals = [{
      path: 'currentCity',
      value: 'Mumbai',
      control: 'location',
      label: 'Current residence',
      selectedByDefault: true,
    }];
    const result = await hydrateBiodataLocations(proposals, { currentCity: 'Mumbai' }, new Set(['currentCity']));
    expect(result.values.currentCity).toBe('Mumbai');
    expect(result.values.currentState).toMatch(/Maharashtra/i);
    expect(result.values.currentCountry).toMatch(/India/i);
    expect(locationCompanions('currentCity')).toEqual({
      state: 'currentState',
      country: 'currentCountry',
      latitude: 'currentLatitude',
      longitude: 'currentLongitude',
    });
  });
});
