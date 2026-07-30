import {
  hasDesktopPlatformWithMobileUa,
  hasPhoneSizedViewport,
  hasTouchCapability,
  isAllowedMobileAppDevice,
  isAndroidPhone,
  isIPhone,
  isInStandaloneMode,
  looksLikeDesktopViewportEmulation,
} from './deviceAccess';

describe('deviceAccess', () => {
  const originalNavigator = global.navigator;
  const originalMatchMedia = window.matchMedia;
  const originalOntouch = window.ontouchstart;
  const originalInnerWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth');
  const originalInnerHeight = Object.getOwnPropertyDescriptor(window, 'innerHeight');
  const originalOuterWidth = Object.getOwnPropertyDescriptor(window, 'outerWidth');

  afterEach(() => {
    Object.defineProperty(global, 'navigator', {
      configurable: true,
      value: originalNavigator,
    });
    window.matchMedia = originalMatchMedia;
    if (originalOntouch === undefined) {
      try { delete window.ontouchstart; } catch { /* ignore */ }
    } else {
      window.ontouchstart = originalOntouch;
    }
    if (originalInnerWidth) Object.defineProperty(window, 'innerWidth', originalInnerWidth);
    if (originalInnerHeight) Object.defineProperty(window, 'innerHeight', originalInnerHeight);
    if (originalOuterWidth) Object.defineProperty(window, 'outerWidth', originalOuterWidth);
  });

  function mockEnv({
    ua,
    platform = 'iPhone',
    standalone = false,
    touchPoints = 0,
    ontouch = false,
    innerWidth = 390,
    innerHeight = 844,
    outerWidth = 390,
  }) {
    Object.defineProperty(global, 'navigator', {
      configurable: true,
      value: {
        userAgent: ua,
        platform,
        maxTouchPoints: touchPoints,
        standalone: standalone || undefined,
      },
    });
    window.matchMedia = (query) => ({
      matches: standalone && String(query).includes('display-mode: standalone'),
      media: query,
      addEventListener() {},
      removeEventListener() {},
    });
    Object.defineProperty(window, 'innerWidth', { configurable: true, get: () => innerWidth });
    Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => innerHeight });
    Object.defineProperty(window, 'outerWidth', { configurable: true, get: () => outerWidth });
    if (ontouch) window.ontouchstart = null;
    else {
      try { delete window.ontouchstart; } catch { /* ignore */ }
    }
  }

  it('allows iPhone with touch and phone viewport', () => {
    mockEnv({
      ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
      platform: 'iPhone',
      touchPoints: 5,
      innerWidth: 390,
      outerWidth: 390,
    });
    expect(isIPhone()).toBe(true);
    expect(hasTouchCapability()).toBe(true);
    expect(hasPhoneSizedViewport()).toBe(true);
    expect(isAllowedMobileAppDevice()).toBe(true);
  });

  it('allows Android phone with touch and phone viewport', () => {
    mockEnv({
      ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Mobile Safari/537.36',
      platform: 'Linux armv8l',
      touchPoints: 5,
      innerWidth: 412,
      outerWidth: 412,
    });
    expect(isAndroidPhone()).toBe(true);
    expect(isAllowedMobileAppDevice()).toBe(true);
  });

  it('blocks desktop Chrome without mobile UA', () => {
    mockEnv({
      ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
      platform: 'Win32',
      touchPoints: 0,
      innerWidth: 1440,
      outerWidth: 1440,
    });
    expect(isAllowedMobileAppDevice()).toBe(false);
  });

  it('blocks iPad even with touch', () => {
    mockEnv({
      ua: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15',
      platform: 'iPad',
      touchPoints: 5,
      innerWidth: 768,
      outerWidth: 768,
    });
    expect(isAllowedMobileAppDevice()).toBe(false);
  });

  it('allows standalone PWA on any device', () => {
    mockEnv({
      ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0',
      platform: 'Win32',
      touchPoints: 0,
      standalone: true,
      innerWidth: 1440,
      outerWidth: 1440,
    });
    expect(isInStandaloneMode()).toBe(true);
    expect(isAllowedMobileAppDevice()).toBe(true);
  });

  it('blocks Chrome DevTools mobile UA with desktop platform (Win32)', () => {
    mockEnv({
      ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
      platform: 'Win32',
      touchPoints: 5,
      innerWidth: 370,
      outerWidth: 370,
    });
    expect(hasDesktopPlatformWithMobileUa()).toBe(true);
    expect(isAllowedMobileAppDevice()).toBe(false);
  });

  it('blocks Chrome device toolbar when outerWidth is much wider than viewport', () => {
    mockEnv({
      ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Mobile Safari/537.36',
      platform: 'Linux armv8l',
      touchPoints: 5,
      innerWidth: 370,
      innerHeight: 624,
      outerWidth: 1400,
    });
    expect(looksLikeDesktopViewportEmulation()).toBe(true);
    expect(isAllowedMobileAppDevice()).toBe(false);
  });
});
