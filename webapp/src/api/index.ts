/**
 * Central API entry point. Features call `api.<resource>.<operation>()` and never know
 * whether data comes from the Python API or from the mock layer (docs/04 §8).
 *
 * Start-up (src/main.tsx) replaces the real services of mocked resources with mock
 * services, based on VITE_API_MODE and VITE_API_MOCK_RESOURCES.
 */
import { config } from '@/config';
import { createRealAuthService, type AuthService } from './auth';
import { createHttpClient } from './client';

export interface ApiServices {
  readonly auth: AuthService;
}

export function createRealServices(apiOrigin: string): ApiServices {
  // The client asks the active auth service to refresh the token on a 401.
  const http = createHttpClient(apiOrigin, () => () => active.auth.refresh());
  return {
    auth: createRealAuthService(http),
  };
}

let active: ApiServices = createRealServices(config.apiBaseUrl);

/** Replaces some services (start-up mock wiring and tests only). */
export function installServices(overrides: Partial<ApiServices>): void {
  active = { ...active, ...overrides };
}

/** Restores the real services (tests only). */
export function resetServices(): void {
  active = createRealServices(config.apiBaseUrl);
}

/** The services the app uses. Always read through this object, never cache a service. */
export const api: ApiServices = {
  get auth() {
    return active.auth;
  },
};

export { AppError, isAppError, toAppError } from './errors';
export type { AppErrorKind, AppErrorMessageKey, FieldError } from './errors';
export type { AuthService, SignInInput } from './auth';
