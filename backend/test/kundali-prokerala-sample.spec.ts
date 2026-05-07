import { KundaliEngineService } from '../src/kundali/kundali-engine.service';

describe('KundaliEngineService ProKerala sample alignment', () => {
  const astroComputation = {
    deriveCoreAstro: jest.fn(async (input: { profileId: string }) => {
      if (input.profileId === 'boy') {
        return {
          nakshatra: 'Revati',
          rashi: 'Meena',
          moonSiderealLongitude: 350.46375438342466,
          marsHouseFromLagna: 6,
        };
      }

      return {
        nakshatra: 'Uttara Bhadrapada',
        rashi: 'Meena',
        moonSiderealLongitude: 342,
        marsHouseFromLagna: 4,
      };
    }),
  };

  const engine = new KundaliEngineService(astroComputation as never);

  it('matches the current reference sample score breakdown', async () => {
    const result = await engine.computeMatch(
      {
        profileId: 'boy',
        fullName: 'Atharva',
        firstName: 'Atharva',
        birthDate: '2002-08-26',
        dobIso: '2002-08-26',
        birthTime: '09:17 PM',
        birthPlace: 'Aurangabad, Maharashtra, India',
        birthLatitude: 19.8762,
        birthLongitude: 75.3433,
        birthTimezone: 'Asia/Kolkata',
        gender: 'MALE',
      },
      {
        profileId: 'girl',
        fullName: 'Smruti',
        firstName: 'Smruti',
        birthDate: '2002-08-26',
        dobIso: '2002-08-26',
        birthTime: '12:10 AM',
        birthPlace: 'Nagpur, Maharashtra, India',
        birthLatitude: 21.1458,
        birthLongitude: 79.0882,
        birthTimezone: 'Asia/Kolkata',
        gender: 'FEMALE',
      },
    );

    expect(result.girlComputed.rashi).toBe('Meena');
    expect(result.boyComputed.rashi).toBe('Meena');
    expect(result.girlComputed.nakshatra).toBe('Uttara Bhadrapada');
    expect(result.boyComputed.nakshatra).toBe('Revati');
    expect(result.rows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ guna: 'Varna Koot', girl: 'Brahmin', boy: 'Brahmin', obtainedPoint: 1 }),
        expect.objectContaining({ guna: 'Vasya Koot', girl: 'Jalachara', boy: 'Jalachara', obtainedPoint: 2 }),
        expect.objectContaining({ guna: 'Tara Koot', girl: 'Uttara Bhadrapada', boy: 'Revati', obtainedPoint: 3 }),
        expect.objectContaining({ guna: 'Yoni Koot', girl: 'Gau', boy: 'Gaja', obtainedPoint: 2 }),
        expect.objectContaining({ guna: 'Graha Maitri', girl: 'Jupiter', boy: 'Jupiter', obtainedPoint: 5 }),
        expect.objectContaining({ guna: 'Gana Koot', girl: 'Manushya', boy: 'Devata', obtainedPoint: 6 }),
        expect.objectContaining({ guna: 'Bhakoot Koot', girl: 'Meena', boy: 'Meena', obtainedPoint: 7 }),
        expect.objectContaining({ guna: 'Nadi Koot', girl: 'Madhya', boy: 'Antya', obtainedPoint: 8 }),
      ]),
    );
    expect(result.totalObtained).toBe(34);
    expect(result.totalMaximum).toBe(36);
  });
});