import { describe, expect, it } from 'vitest';
import { ConfigError, DEFAULT_AGENCY_TIME_ZONE, parseEnv } from './env';

describe('parseEnv', () => {
  it('accepts a minimal development configuration', () => {
    expect(parseEnv({ VITE_APP_ENV: 'development' })).toEqual({
      appEnv: 'development',
      apiBaseUrl: '',
      agencyTimeZone: DEFAULT_AGENCY_TIME_ZONE,
    });
  });

  it('trims values and keeps a valid time zone', () => {
    const config = parseEnv({
      VITE_APP_ENV: ' uat ',
      VITE_API_BASE_URL: ' https://api.example.invalid ',
      VITE_AGENCY_TIME_ZONE: ' America/Chicago ',
    });
    expect(config).toEqual({
      appEnv: 'uat',
      apiBaseUrl: 'https://api.example.invalid',
      agencyTimeZone: 'America/Chicago',
    });
  });

  it('rejects a missing or unknown environment', () => {
    expect(() => parseEnv({})).toThrow(ConfigError);
    expect(() => parseEnv({ VITE_APP_ENV: 'staging' })).toThrow(/VITE_APP_ENV/);
  });

  it('rejects an API URL that is not absolute', () => {
    expect(() =>
      parseEnv({ VITE_APP_ENV: 'development', VITE_API_BASE_URL: 'api.example' }),
    ).toThrow(/absolute URL/);
  });

  it('requires HTTPS outside development (FedRAMP SC-8)', () => {
    expect(() =>
      parseEnv({ VITE_APP_ENV: 'production', VITE_API_BASE_URL: 'http://api.example.invalid' }),
    ).toThrow(/HTTPS/);
    expect(
      parseEnv({ VITE_APP_ENV: 'development', VITE_API_BASE_URL: 'http://localhost:8000' })
        .apiBaseUrl,
    ).toBe('http://localhost:8000');
  });

  it('rejects an invalid time zone', () => {
    expect(() =>
      parseEnv({ VITE_APP_ENV: 'development', VITE_AGENCY_TIME_ZONE: 'Mars/Olympus' }),
    ).toThrow(/time zone/);
  });

  it('returns a frozen object', () => {
    expect(Object.isFrozen(parseEnv({ VITE_APP_ENV: 'development' }))).toBe(true);
  });
});
