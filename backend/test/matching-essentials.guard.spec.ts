import { MatchingEssentialsGuard } from '../src/verification/matching-essentials.guard';

describe('MatchingEssentialsGuard', () => {
  it('always allows (profile essentials lock removed)', () => {
    const guard = new MatchingEssentialsGuard();
    expect(guard.canActivate()).toBe(true);
  });
});
