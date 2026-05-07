import {
  deriveYoni,
  scoreVarna,
  scoreVasya,
  scoreTara,
  scoreYoni,
  scoreGrahaMaitri,
  scoreGana,
  scoreBhakoot,
  scoreNadi,
} from '../src/kundali/rules/ashtakoot-rules';

describe('Ashtakoot rules', () => {
  it('scores Varna (1/0)', () => {
    expect(scoreVarna('Brahmin', 'Brahmin')).toBe(1);
    expect(scoreVarna('Brahmin', 'Shudra')).toBe(0);
  });

  it('scores Vasya (2/1/0)', () => {
    expect(scoreVasya('Jalachara', 'Jalachara')).toBe(2);
    expect(scoreVasya('Jalachara', 'Manava')).toBe(1);
    expect(scoreVasya('Keeta', 'Vanachara')).toBe(0);
  });

  it('scores Tara (3/1.5/0)', () => {
    expect(scoreTara(0, 0)).toBeGreaterThanOrEqual(0);
    expect(scoreTara(0, 1)).toBeLessThanOrEqual(3);
    expect(scoreTara(13, 24)).toBeLessThanOrEqual(3);
    expect(scoreTara(25, 26)).toBe(3);
  });

  it('scores Yoni (4/2/0)', () => {
    expect(scoreYoni('Gau', 'Gau')).toBe(4);
    expect(scoreYoni('Gau', 'Gaja')).toBe(2);
    expect(scoreYoni('Sarpa', 'Nakula')).toBe(0);
  });

  it('derives Yoni from explicit nakshatra mapping', () => {
    expect(deriveYoni(25)).toBe('Gau');
    expect(deriveYoni(26)).toBe('Gaja');
  });

  it('scores Graha Maitri (0-5)', () => {
    const score = scoreGrahaMaitri('Meena', 'Dhanu');
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(5);
  });

  it('scores Gana (0-6)', () => {
    expect(scoreGana('Devata', 'Devata')).toBe(6);
    expect(scoreGana('Manushya', 'Devata')).toBe(6);
    expect(scoreGana('Rakshasa', 'Devata')).toBe(1);
  });

  it('scores Bhakoot (0/7)', () => {
    expect(scoreBhakoot(0, 1)).toBe(0);
    expect(scoreBhakoot(0, 3)).toBe(7);
  });

  it('scores Nadi (0/8)', () => {
    expect(scoreNadi('Adi', 'Adi')).toBe(0);
    expect(scoreNadi('Adi', 'Madhya')).toBe(8);
  });
});
