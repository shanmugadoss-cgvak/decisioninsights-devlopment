/**
 * Build-time configuration (docs/04-technical-architecture.md §13).
 *
 * Every VITE_ value is compiled into the public JavaScript bundle, so these
 * settings must never contain secrets, keys or personal data (FedRAMP SC-28).
 * Values are checked once at start-up; an invalid configuration stops the app
 * with a safe message instead of running half-configured.
 */
import { API_RESOURCES, type ApiMode, type ApiResource } from '@/constants/api';

export const APP_ENVS = ['development', 'uat', 'production'] as const;
export type AppEnv = (typeof APP_ENVS)[number];

/** Agency time zone when none is configured (docs/01 A7). */
export const DEFAULT_AGENCY_TIME_ZONE = 'America/New_York';
const DEFAULT_MOCK_LATENCY_MS = 400;
/** The mock claimant answers reflection questions one minute after they are sent. */
const DEFAULT_MOCK_REFLECTION_REPLY_MS = 60_000;

export interface AppConfig {
  /** development | uat | production. Mocks are allowed only in development. */
  readonly appEnv: AppEnv;
  /** Adjudicator API (BFF) origin. Required whenever a resource uses the real API. */
  readonly apiBaseUrl: string;
  /** IANA time zone used for dates, "Today"/"Tomorrow" and countdowns. */
  readonly agencyTimeZone: string;
  /** mock: every resource uses the mock layer. real: every resource calls the API. */
  readonly apiMode: ApiMode;
  /** In real mode, resources that stay on mocks (development only). */
  readonly mockResources: readonly ApiResource[];
  /** Mock scenario name (development only); validated by the mock layer. */
  readonly mockScenario: string;
  /** Simulated network delay for mock responses, in milliseconds. */
  readonly mockLatencyMs: number;
  /** Mock only: how long after Send to Claimant the fictional claimant answers; 0 = never. */
  readonly mockReflectionReplyMs: number;
  /**
   * The read-only previous-week view (DI-FR-HI-14, pending Q15). On by default in development,
   * off elsewhere unless set to true.
   */
  readonly previousWeekView: boolean;
}

export interface RawEnv {
  readonly VITE_APP_ENV?: string;
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_AGENCY_TIME_ZONE?: string;
  readonly VITE_API_MODE?: string;
  readonly VITE_API_MOCK_RESOURCES?: string;
  readonly VITE_MOCK_SCENARIO?: string;
  readonly VITE_MOCK_LATENCY_MS?: string;
  readonly VITE_MOCK_REFLECTION_REPLY_MS?: string;
  readonly VITE_FEATURE_PREVIOUS_WEEK_VIEW?: string;
}

export class ConfigError extends Error {
  override readonly name = 'ConfigError';
}

function isAppEnv(value: string): value is AppEnv {
  return (APP_ENVS as readonly string[]).includes(value);
}

function isApiResource(value: string): value is ApiResource {
  return (API_RESOURCES as readonly string[]).includes(value);
}

function isValidTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

function parseApiMode(raw: string | undefined, appEnv: AppEnv): ApiMode {
  const value = raw?.trim() ?? '';
  if (value === '') return appEnv === 'development' ? 'mock' : 'real';
  if (value !== 'mock' && value !== 'real') {
    throw new ConfigError('VITE_API_MODE must be "mock" or "real".');
  }
  return value;
}

function parseMockResources(raw: string | undefined): ApiResource[] {
  const items = (raw ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '');
  const unknown = items.filter((item) => !isApiResource(item));
  if (unknown.length > 0) {
    throw new ConfigError(`VITE_API_MOCK_RESOURCES accepts: ${API_RESOURCES.join(', ')}.`);
  }
  return [...new Set(items as ApiResource[])];
}

function parseLatency(raw: string | undefined): number {
  const value = raw?.trim() ?? '';
  if (value === '') return DEFAULT_MOCK_LATENCY_MS;
  const ms = Number(value);
  if (!Number.isInteger(ms) || ms < 0 || ms > 10_000) {
    throw new ConfigError('VITE_MOCK_LATENCY_MS must be a whole number from 0 to 10000.');
  }
  return ms;
}

function parseReplyDelay(raw: string | undefined): number {
  const value = raw?.trim() ?? '';
  if (value === '') return DEFAULT_MOCK_REFLECTION_REPLY_MS;
  const ms = Number(value);
  if (!Number.isInteger(ms) || ms < 0 || ms > 3_600_000) {
    throw new ConfigError(
      'VITE_MOCK_REFLECTION_REPLY_MS must be a whole number from 0 to 3600000 (0 = never).',
    );
  }
  return ms;
}

function parseSwitch(raw: string | undefined, name: string, fallback: boolean): boolean {
  const value = raw?.trim() ?? '';
  if (value === '') return fallback;
  if (value !== 'true' && value !== 'false') {
    throw new ConfigError(`${name} must be "true" or "false".`);
  }
  return value === 'true';
}

export function parseEnv(raw: RawEnv): AppConfig {
  const appEnv = raw.VITE_APP_ENV?.trim() ?? '';
  if (!isAppEnv(appEnv)) {
    throw new ConfigError(`VITE_APP_ENV must be one of: ${APP_ENVS.join(', ')}.`);
  }

  const apiBaseUrl = raw.VITE_API_BASE_URL?.trim() ?? '';
  if (apiBaseUrl !== '') {
    let url: URL;
    try {
      url = new URL(apiBaseUrl);
    } catch {
      throw new ConfigError('VITE_API_BASE_URL must be an absolute URL.');
    }
    // HTTPS only outside local development (FedRAMP SC-8).
    if (appEnv !== 'development' && url.protocol !== 'https:') {
      throw new ConfigError('VITE_API_BASE_URL must use HTTPS outside development.');
    }
  }

  // An empty value falls back to the default, like an unset one.
  const configuredZone = raw.VITE_AGENCY_TIME_ZONE?.trim() ?? '';
  const agencyTimeZone = configuredZone === '' ? DEFAULT_AGENCY_TIME_ZONE : configuredZone;
  if (!isValidTimeZone(agencyTimeZone)) {
    throw new ConfigError('VITE_AGENCY_TIME_ZONE must be a valid IANA time zone.');
  }

  const apiMode = parseApiMode(raw.VITE_API_MODE, appEnv);
  const mockResources = parseMockResources(raw.VITE_API_MOCK_RESOURCES);
  const usesMocks = apiMode === 'mock' || mockResources.length > 0;

  // Mocks never reach UAT or production (FedRAMP CM-7, docs/04 §8).
  if (appEnv !== 'development' && usesMocks) {
    throw new ConfigError('Mock data is allowed only when VITE_APP_ENV is development.');
  }
  if (apiMode === 'mock' && mockResources.length > 0) {
    throw new ConfigError('VITE_API_MOCK_RESOURCES is used only when VITE_API_MODE is real.');
  }
  const usesRealApi = apiMode === 'real' && mockResources.length < API_RESOURCES.length;
  if (usesRealApi && apiBaseUrl === '') {
    throw new ConfigError('VITE_API_BASE_URL is required when the real API is used.');
  }

  return Object.freeze({
    appEnv,
    apiBaseUrl,
    agencyTimeZone,
    apiMode,
    mockResources: Object.freeze(mockResources),
    mockScenario: usesMocks ? (raw.VITE_MOCK_SCENARIO?.trim() ?? '') : '',
    mockLatencyMs: parseLatency(raw.VITE_MOCK_LATENCY_MS),
    mockReflectionReplyMs: parseReplyDelay(raw.VITE_MOCK_REFLECTION_REPLY_MS),
    previousWeekView: parseSwitch(
      raw.VITE_FEATURE_PREVIOUS_WEEK_VIEW,
      'VITE_FEATURE_PREVIOUS_WEEK_VIEW',
      appEnv === 'development',
    ),
  });
}

/** True when the resource is served by the mock layer. */
export function isMockedResource(config: AppConfig, resource: ApiResource): boolean {
  return config.apiMode === 'mock' || config.mockResources.includes(resource);
}
