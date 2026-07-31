import { getSignupStageMeta } from './signupProgress';

describe('getSignupStageMeta', () => {
  it('labels the language and profile-for screens', () => {
    expect(getSignupStageMeta({ showSignupLangPrompt: true })).toMatchObject({
      eyebrow: 'Account',
      stepLabel: 'Account · getting started',
    });
    expect(getSignupStageMeta({ showProfileForPrompt: true })).toMatchObject({
      eyebrow: 'Account',
      stepLabel: 'Account · getting started',
    });
  });

  it('labels biodata, aadhaar, confirm and whats-next stages', () => {
    expect(getSignupStageMeta({ step: 2, gateStage: 'biodata' }).stepLabel)
      .toContain('biodata');
    expect(getSignupStageMeta({ step: 2, gateStage: 'aadhaar' }).stepLabel)
      .toContain('verification');
    expect(getSignupStageMeta({ step: 2, gateStage: 'confirm' }).stepLabel)
      .toContain('confirm');
    expect(getSignupStageMeta({ step: 2, gateStage: 'whatsNext' })).toMatchObject({
      eyebrow: 'Finish',
      stepLabel: "Finish · what's next",
    });
  });
});
