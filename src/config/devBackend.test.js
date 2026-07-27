import { resolveApiBaseUrl } from './devBackend';

describe('devBackend', () => {
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    delete process.env.REACT_APP_API_URL;
  });

  it('uses same-origin /api in development for LAN-friendly proxying', () => {
    process.env.NODE_ENV = 'development';
    expect(resolveApiBaseUrl()).toBe('/api');
  });

  it('uses /api in production', () => {
    process.env.NODE_ENV = 'production';
    expect(resolveApiBaseUrl()).toBe('/api');
  });

  it('honours REACT_APP_API_URL when set', () => {
    process.env.REACT_APP_API_URL = 'https://api.example.com/api/';
    expect(resolveApiBaseUrl()).toBe('https://api.example.com/api');
  });
});
