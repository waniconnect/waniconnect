jest.mock('../src/kundali/swisseph-loader', () => {
  class MockSwissEph {
    readonly SE_MOON = 1;
    readonly SE_MARS = 4;
    readonly SEFLG_SWIEPH = 2;
    readonly SEFLG_SPEED = 256;
    readonly SEFLG_SIDEREAL = 65536;
    readonly SE_SIDM_LAHIRI = 1;

    async initSwissEph(): Promise<void> {}

    set_sid_mode(): void {}

    julday(year: number, month: number, day: number, hour: number): number {
      return Number(`${year}${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}`) + hour / 100;
    }

    calc_ut(jd: number, body: number): Float64Array {
      const isAurangabadSample = Math.floor(jd) === 20020826;

      if (body === this.SE_MOON) {
        return new Float64Array([isAurangabadSample ? 310 : 45]);
      }

      return new Float64Array([isAurangabadSample ? 130 : 90]);
    }

    houses_ex(jd: number): { cusps: Float64Array; ascmc: Float64Array } {
      const isAurangabadSample = Math.floor(jd) === 20020826;
      return {
        cusps: new Float64Array(13),
        ascmc: new Float64Array([isAurangabadSample ? 100 : 60]),
      };
    }
  }

  return {
    loadSwissEph: async () => new MockSwissEph(),
  };
});

import { AstroComputationService } from '../src/kundali/astro-computation.service';

describe('AstroComputationService', () => {
  const service = new AstroComputationService();

  it('derives deterministic rashi and nakshatra from birth date/time/place coordinates', async () => {
    const result = await service.deriveCoreAstro({
      profileId: 'boy-1',
      birthDate: '2002-08-26',
      birthTime: '21:17',
      birthPlace: 'Aurangabad',
      birthLatitude: 19.8762,
      birthLongitude: 75.3433,
      birthTimezone: 'Asia/Kolkata',
    });

    expect(result.rashi).toBe('Kumbha');
    expect(result.nakshatra).toBe('Shatabhisha');
    expect(result.marsHouseFromLagna).toBeGreaterThanOrEqual(1);
    expect(result.marsHouseFromLagna).toBeLessThanOrEqual(12);
  });

  it('accepts both 24-hour and AM/PM birth time formats', async () => {
    const twentyFourHour = await service.deriveCoreAstro({
      profileId: 'girl-24h',
      birthDate: '2002-08-20',
      birthTime: '00:10',
      birthPlace: 'Nagpur',
      birthLatitude: 21.1458,
      birthLongitude: 79.0882,
      birthTimezone: 'Asia/Kolkata',
    });

    const amPm = await service.deriveCoreAstro({
      profileId: 'girl-ampm',
      birthDate: '2002-08-20',
      birthTime: '12:10 AM',
      birthPlace: 'Nagpur',
      birthLatitude: 21.1458,
      birthLongitude: 79.0882,
      birthTimezone: 'Asia/Kolkata',
    });

    expect(amPm.rashi).toBe(twentyFourHour.rashi);
    expect(amPm.nakshatra).toBe(twentyFourHour.nakshatra);
    expect(amPm.moonSiderealLongitude).toBeCloseTo(twentyFourHour.moonSiderealLongitude, 8);
  });
});
