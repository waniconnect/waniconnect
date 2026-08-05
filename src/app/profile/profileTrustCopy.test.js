import { TRUST_INSIGHTS_INTRO, incomeRowCaption } from './profileTrustCopy';

describe('profileTrustCopy Phase 4', () => {
  it('keeps insights intro non-empty and plain', () => {
    expect(TRUST_INSIGHTS_INTRO).toMatch(/not as a pass\/fail/i);
  });

  it('income caption keeps self-reported framing', () => {
    expect(incomeRowCaption()).toMatch(/self-reported/i);
  });
});
