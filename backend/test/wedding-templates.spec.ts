import {
  RETIRED_SEED_TITLES,
  WEDDING_LISTS_VERSION,
  WEDDING_PROGRAMS,
} from '../src/wedding/wedding-templates';

describe('wedding samagri templates', () => {
  test('list version is bumped for the itemised Wani samagri list', () => {
    expect(WEDDING_LISTS_VERSION).toBe(2);
  });

  test('every samagri row has a dedicated section and quantity', () => {
    for (const program of WEDDING_PROGRAMS) {
      for (const side of ['GROOM', 'BRIDE'] as const) {
        for (const item of program.items[side]) {
          if (item.kind !== 'SAMAGRI') continue;
          expect(item.sectionEn).toBeTruthy();
          expect(item.sectionMr).toBeTruthy();
          expect(item.quantity).toBeTruthy();
          expect(item.titleEn.includes(',')).toBe(false);
        }
      }
    }
  });

  test('Devi Diwali, Seemant, Haldi, wedding and saptapadi follow the family list', () => {
    const byKey = Object.fromEntries(WEDDING_PROGRAMS.map((program) => [program.key, program]));
    const titles = (key: string, side: 'GROOM' | 'BRIDE' = 'BRIDE') =>
      byKey[key].items[side].map((item) => item.titleMr);

    expect(titles('dev-deepavali')).toEqual(expect.arrayContaining(['सुपारी', 'हळदखंडे', 'खोबरावाटी', 'कणकिये दिवे']));
    expect(byKey['dev-deepavali'].items.BRIDE.find((item) => item.titleMr === 'सुपारी')?.quantity).toBe('200 g');
    expect(byKey['dev-deepavali'].items.BRIDE.find((item) => item.titleMr === 'खोबरावाटी')?.quantity).toBe('7');
    expect(byKey['dev-deepavali'].items.BRIDE.find((item) => item.titleMr === 'कणकिये दिवे')?.quantity).toBe('10+1=11');

    expect(titles('seemant-pujan')).toEqual(expect.arrayContaining(['हळदखंडे', 'लाल करदोरे', 'हार गुच्छ']));
    expect(byKey['seemant-pujan'].items.BRIDE.find((item) => item.titleMr === 'हळदखंडे')?.quantity).toBe('11');

    expect(titles('haldi')).toEqual(expect.arrayContaining(['लोखंडी काकण', 'हळदीचे थाट', 'तेलाची वाटी']));
    expect(titles('wedding')).toEqual(expect.arrayContaining(['अंतरपाटशाल', 'अक्षता', 'हारगुच्छ']));
    expect(byKey.wedding.items.BRIDE.find((item) => item.titleMr === 'हारगुच्छ')?.quantity).toBe('2');
    expect(titles('saptapadi')).toEqual(expect.arrayContaining(['चौरंगपाट', 'साळीच्या लाह्या', 'होमकुंड']));
    expect(byKey.saptapadi.items.BRIDE.find((item) => item.titleMr === 'तूप')?.quantity).toBe('200 g');
  });

  test('groom-side rites stay on the boy side and new list programs exist', () => {
    const keys = WEDDING_PROGRAMS.map((program) => program.key);
    expect(keys).toEqual(expect.arrayContaining([
      'kunku-magne',
      'rukhvat',
      'maya-sthapan',
      'vardhava',
      'kanyadaan-hatola',
      'sada',
      'shej',
      'jhaal',
      'mandav-shipne',
    ]));
    const kunku = WEDDING_PROGRAMS.find((program) => program.key === 'kunku-magne');
    expect(kunku?.items.GROOM.some((item) => item.titleMr === 'नारळ' && item.quantity === '7')).toBe(true);
    expect(kunku?.items.BRIDE.every((item) => item.kind === 'TASK')).toBe(true);
    expect(WEDDING_PROGRAMS.find((program) => program.key === 'maya-sthapan')
      ?.items.BRIDE.find((item) => item.titleMr === 'करवे')?.quantity).toBe('32');
    expect(WEDDING_PROGRAMS.find((program) => program.key === 'jhaal')
      ?.items.BRIDE.find((item) => item.titleMr === 'नारळ')?.quantity).toBe('13');
  });

  test('retired combined seed titles are not reused as current item titles', () => {
    const current = new Set(
      WEDDING_PROGRAMS.flatMap((program) => [...program.items.GROOM, ...program.items.BRIDE].map((item) => item.titleEn)),
    );
    for (const title of RETIRED_SEED_TITLES) {
      expect(current.has(title)).toBe(false);
    }
  });
});
