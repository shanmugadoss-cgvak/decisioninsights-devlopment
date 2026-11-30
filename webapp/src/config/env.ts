/**
 * Build-time configuration (docs/04-technical-architecture.md §13).
 *
 * Every VITE_ value is compiled into the public JavaScript bundle, so these
 * settings must never contain secrets, keys or personal data (FedRAMP SC-28).
 * Values are checked once at start-up; an invalid configuration stops the app
 * with a safe message instead of running half-configured.
 *
 * The mock switches (VITE_API_MODE, VITE_API_MOCK_RESOURCES, VITE_MOCK_SCENARIO)
 * are added with the API and mock layer in milestone M2 (docs/04 §8.3).
 */

export const APP_ENVS = ['development', 'uat', 'production'] as const;
export type AppEnv = (typeof APP_ENVS)[number];

/** Agency time zone when none is configured (docs/01 A7). */
export const DEFAULT_AGENCY_TIME_ZONE = 'America/New_York';

export interface AppConfig {
  /** development | uat | production. The Demo accounts panel is allowed only in development. */
  readonly appEnv: AppEnv;
  /** Adjudicator API (BFF) origin; empty until the API layer is wired (M2). */
  readonly apiBaseUrl: string;
  /** IANA time zone used for dates, "Today"/"Tomorrow" and countdowns. */
  readonly agencyTimeZone: string;
}

export interface RawEnv {
  readonly VITE_APP_ENV?: string;
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_AGENCY_TIME_ZONE?: string;
}

export class ConfigError extends Error {
  override readonly name = 'ConfigError';
}

function isAppEnv(value: string): value is AppEnv {
  return (APP_ENVS as readonly string[]).includes(value);
}

function isValidTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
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

  return Object.freeze({ appEnv, apiBaseUrl, agencyTimeZone });
}
