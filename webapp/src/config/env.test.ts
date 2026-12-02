import { describe, expect, it } from 'vitest';
import { ConfigError, DEFAULT_AGENCY_TIME_ZONE, isMockedResource, parseEnv } from './env';

describe('parseEnv', () => {
  it('defaults to mocks in development', () => {
    expect(parseEnv({ VITE_APP_ENV: 'development' })).toEqual({
      appEnv: 'development',
      apiBaseUrl: '',
      agencyTimeZone: DEFAULT_AGENCY_TIME_ZONE,
      apiMode: 'mock',
      mockResources: [],
      mockScenario: '',
      mockLatencyMs: 400,
      mockReflectionReplyMs: 60_000,
      previousWeekView: true,
    });
  });

  it('defaults to the real API outside development and needs its URL', () => {
    expect(() => parseEnv({ VITE_APP_ENV: 'production' })).toThrow(/VITE_API_BASE_URL/);
    const config = parseEnv({
      VITE_APP_ENV: ' uat ',
      VITE_API_BASE_URL: ' https://api.example.invalid ',
      VITE_AGENCY_TIME_ZONE: ' America/Chicago ',
    });
    expect(config.appEnv).toBe('uat');
    expect(config.apiMode).toBe('real');
    expect(config.apiBaseUrl).toBe('https://api.example.invalid');
    expect(config.agencyTimeZone).toBe('America/Chicago');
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
      parseEnv({
        VITE_APP_ENV: 'development',
        VITE_API_MODE: 'real',
        VITE_API_BASE_URL: 'http://localhost:8000',
      }).apiBaseUrl,
    ).toBe('http://localhost:8000');
  });

  it('rejects an invalid time zone', () => {
    expect(() =>
      parseEnv({ VITE_APP_ENV: 'development', VITE_AGENCY_TIME_ZONE: 'Mars/Olympus' }),
    ).toThrow(/time zone/);
  });

  it('refuses mocks outside development (FedRAMP CM-7)', () => {
    expect(() =>
      parseEnv({
        VITE_APP_ENV: 'production',
        VITE_API_MODE: 'mock',
        VITE_API_BASE_URL: 'https://api.example.invalid',
      }),
    ).toThrow(/development/);
    expect(() =>
      parseEnv({
        VITE_APP_ENV: 'uat',
        VITE_API_MODE: 'real',
        VITE_API_MOCK_RESOURCES: 'auth',
        VITE_API_BASE_URL: 'https://api.example.invalid',
      }),
    ).toThrow(/development/);
  });

  it('validates the mock switches', () => {
    expect(() => parseEnv({ VITE_APP_ENV: 'development', VITE_API_MODE: 'fake' })).toThrow(
      /VITE_API_MODE/,
    );
    expect(() =>
      parseEnv({
        VITE_APP_ENV: 'development',
        VITE_API_MODE: 'real',
        VITE_API_MOCK_RESOURCES: 'auth,unknown',
      }),
    ).toThrow(/VITE_API_MOCK_RESOURCES/);
    expect(() =>
      parseEnv({
        VITE_APP_ENV: 'development',
        VITE_API_MODE: 'mock',
        VITE_API_MOCK_RESOURCES: 'auth',
      }),
    ).toThrow(/only when VITE_API_MODE is real/);
    expect(() => parseEnv({ VITE_APP_ENV: 'development', VITE_MOCK_LATENCY_MS: '-1' })).toThrow(
      /VITE_MOCK_LATENCY_MS/,
    );
  });

  it('keeps the scenario only when mocks are used', () => {
    expect(
      parseEnv({ VITE_APP_ENV: 'development', VITE_MOCK_SCENARIO: 'sign-in-fails' }).mockScenario,
    ).toBe('sign-in-fails');
    expect(
      parseEnv({
        VITE_APP_ENV: 'development',
        VITE_API_MODE: 'real',
        VITE_API_BASE_URL: 'http://localhost:8000',
        VITE_MOCK_SCENARIO: 'sign-in-fails',
      }).mockScenario,
    ).toBe('');
  });

  it('tells which resources are mocked', () => {
    const mock = parseEnv({ VITE_APP_ENV: 'development' });
    expect(isMockedResource(mock, 'auth')).toBe(true);
    const mixed = parseEnv({
      VITE_APP_ENV: 'development',
      VITE_API_MODE: 'real',
      VITE_API_BASE_URL: 'http://localhost:8000',
      VITE_API_MOCK_RESOURCES: 'auth',
    });
    expect(isMockedResource(mixed, 'auth')).toBe(true);
    expect(isMockedResource(mixed, 'queue')).toBe(false);
    // Every resource on mocks: no API address needed.
    const allMocked = parseEnv({
      VITE_APP_ENV: 'development',
      VITE_API_MODE: 'real',
      VITE_API_MOCK_RESOURCES: 'auth,queue,claims',
    });
    expect(isMockedResource(allMocked, 'queue')).toBe(true);
  });

  it('returns a frozen object', () => {
    expect(Object.isFrozen(parseEnv({ VITE_APP_ENV: 'development' }))).toBe(true);
  });

  it('turns the previous-week view on in development only, unless set (Q15)', () => {
    expect(parseEnv({ VITE_APP_ENV: 'development' }).previousWeekView).toBe(true);
    expect(
      parseEnv({ VITE_APP_ENV: 'production', VITE_API_BASE_URL: 'https://api.example.test' })
        .previousWeekView,
    ).toBe(false);
    expect(
      parseEnv({ VITE_APP_ENV: 'development', VITE_FEATURE_PREVIOUS_WEEK_VIEW: 'false' })
        .previousWeekView,
    ).toBe(false);
    expect(
      parseEnv({
        VITE_APP_ENV: 'uat',
        VITE_API_BASE_URL: 'https://api.example.test',
        VITE_FEATURE_PREVIOUS_WEEK_VIEW: 'true',
      }).previousWeekView,
    ).toBe(true);
    expect(() =>
      parseEnv({ VITE_APP_ENV: 'development', VITE_FEATURE_PREVIOUS_WEEK_VIEW: 'yes' }),
    ).toThrow('VITE_FEATURE_PREVIOUS_WEEK_VIEW must be "true" or "false".');
  });
});
