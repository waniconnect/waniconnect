import {
  getMatchingEssentialsGaps,
  isMatchingEssentialsGateEnabled,
  matchingEssentialsCopy,
} from '../src/verification/matching-essentials-gate';

describe('matching essentials gate helpers', () => {
  const original = process.env.MATCHING_ESSENTIALS_GATE_ENABLED;

  afterEach(() => {
    process.env.MATCHING_ESSENTIALS_GATE_ENABLED = original;
  });

  it('reads feature flag from env', () => {
    process.env.MATCHING_ESSENTIALS_GATE_ENABLED = 'true';
    expect(isMatchingEssentialsGateEnabled()).toBe(true);
    process.env.MATCHING_ESSENTIALS_GATE_ENABLED = 'false';
    expect(isMatchingEssentialsGateEnabled()).toBe(false);
  });

  it('requires photo plus culture and birth fields', () => {
    expect(getMatchingEssentialsGaps(null)).toEqual([
      'community',
      'currentResidence',
      'birthName',
      'birthPlace',
      'birthTime',
      'photo',
    ]);
  });

  it('builds creator-facing copy', () => {
    const copy = matchingEssentialsCopy({
      missingFields: ['photo'],
      profileFor: 'DAUGHTER',
      surface: 'chat',
    });
    expect(copy.title.toLowerCase()).toContain('daughter');
    expect(copy.body.toLowerCase()).toContain('chat');
  });
});
