import { applyPairMangalException, computeMangalFromDeclaration, parseManglik } from '../src/kundali/rules/mangal-rules';

describe('Mangal rules', () => {
  it('parses manglik values', () => {
    expect(parseManglik('yes')).toBe(true);
    expect(parseManglik('no')).toBe(false);
    expect(parseManglik('unknown')).toBeNull();
  });

  it('computes deterministic mangal from declaration', () => {
    const a = computeMangalFromDeclaration(true);
    const b = computeMangalFromDeclaration(true);
    expect(a).toEqual(b);
  });

  it('applies pairwise exception when both are manglik', () => {
    const boy = computeMangalFromDeclaration(true);
    const girl = computeMangalFromDeclaration(true);
    const result = applyPairMangalException(boy, girl);
    expect(result.boy.hasException).toBe(true);
    expect(result.girl.hasException).toBe(true);
  });
});
