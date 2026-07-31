import {
  getMatchingEssentialsGaps,
  isMatchingEssentialsGateEnabled,
} from '../src/verification/matching-essentials-gate';

describe('matching essentials gate helpers', () => {
  it('keeps the gate permanently disabled', () => {
    process.env.MATCHING_ESSENTIALS_GATE_ENABLED = 'true';
    expect(isMatchingEssentialsGateEnabled()).toBe(false);
  });

  it('still computes gaps for Home nudges / shared helpers', () => {
    expect(getMatchingEssentialsGaps(null)).toEqual([
      'community',
      'currentResidence',
      'birthName',
      'birthPlace',
      'birthTime',
      'photo',
    ]);
  });
});
