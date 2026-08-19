import {
  lastIdentifierStorageKey,
  readLastPortalIdentifier,
  resolvePortalEnvironment,
  writeLastPortalIdentifier,
} from './portalLogin';

describe('resolvePortalEnvironment', () => {
  it('treats loopback and LAN IPs as local', () => {
    expect(resolvePortalEnvironment('localhost').id).toBe('local');
    expect(resolvePortalEnvironment('127.0.0.1').id).toBe('local');
    expect(resolvePortalEnvironment('app.localhost').id).toBe('local');
    expect(resolvePortalEnvironment('192.168.1.20').id).toBe('local');
    expect(resolvePortalEnvironment('').id).toBe('local');
  });

  it('detects staging hosts', () => {
    expect(resolvePortalEnvironment('staging.waniconnect.com')).toEqual({
      id: 'staging',
      label: 'Staging',
      tone: 'amber',
    });
    expect(resolvePortalEnvironment('preview.staging.waniconnect.com').id).toBe('staging');
  });

  it('detects production', () => {
    expect(resolvePortalEnvironment('waniconnect.com').id).toBe('production');
    expect(resolvePortalEnvironment('www.waniconnect.com').label).toBe('Production');
  });

  it('falls back to local in development for unknown hosts', () => {
    expect(resolvePortalEnvironment('dev-box.internal', 'development').id).toBe('local');
  });

  it('shows the hostname for unknown production-like hosts', () => {
    expect(resolvePortalEnvironment('ops.example.com', 'production')).toEqual({
      id: 'other',
      label: 'ops.example.com',
      tone: 'muted',
    });
  });
});

describe('portal last identifier', () => {
  const store = {};

  beforeEach(() => {
    Object.keys(store).forEach((key) => { delete store[key]; });
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key) => (Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null),
        setItem: (key, value) => { store[key] = String(value); },
        removeItem: (key) => { delete store[key]; },
      },
    });
  });

  it('namespaces staff and admin separately', () => {
    expect(lastIdentifierStorageKey('staff')).toBe('waniconnect.portal.lastIdentifier.staff');
    expect(lastIdentifierStorageKey('ADMIN')).toBe('waniconnect.portal.lastIdentifier.admin');
  });

  it('round-trips a remembered email', () => {
    writeLastPortalIdentifier('staff', '  desk@waniconnect.com  ');
    expect(readLastPortalIdentifier('staff')).toBe('desk@waniconnect.com');
    expect(readLastPortalIdentifier('admin')).toBe('');
  });

  it('clears an empty identifier', () => {
    writeLastPortalIdentifier('admin', 'ops@waniconnect.com');
    writeLastPortalIdentifier('admin', '  ');
    expect(readLastPortalIdentifier('admin')).toBe('');
  });
});
