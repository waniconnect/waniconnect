import { trackSignupEvent } from './signupAnalytics';

describe('signupAnalytics', () => {
  let infoSpy;
  let warnSpy;

  beforeEach(() => {
    infoSpy = jest.spyOn(console, 'info').mockImplementation(() => {});
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    window.dataLayer = [];
  });

  afterEach(() => {
    infoSpy.mockRestore();
    warnSpy.mockRestore();
    delete window.dataLayer;
  });

  it('allows known events and strips PII props', () => {
    trackSignupEvent('signup_started', {
      email: 'secret@example.com',
      phone: '9876543210',
      screen: 'contact',
      phase: 'account',
    });

    expect(window.dataLayer).toHaveLength(1);
    const payload = window.dataLayer[0];
    expect(payload.event).toBe('signup_started');
    expect(payload.screen).toBe('contact');
    expect(payload.phase).toBe('account');
    expect(payload.email).toBeUndefined();
    expect(payload.phone).toBeUndefined();
    expect(payload.ts).toEqual(expect.any(String));
  });

  it('ignores unknown events', () => {
    trackSignupEvent('signup_hacker_event', { screen: 'x' });
    expect(window.dataLayer).toHaveLength(0);
    expect(warnSpy).toHaveBeenCalled();
  });
});
