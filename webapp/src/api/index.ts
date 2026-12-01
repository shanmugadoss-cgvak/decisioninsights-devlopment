/**
 * Central API entry point. Features call `api.<resource>.<operation>()` and never know
 * whether data comes from the Python API or from the mock layer (docs/04 §8).
 *
 * Start-up (src/main.tsx) replaces the real services of mocked resources with mock
 * services, based on VITE_API_MODE and VITE_API_MOCK_RESOURCES.
 */
import { config } from '@/config';
import { createRealAuthService, type AuthService } from './auth';
import { createRealClaimsService, type ClaimsService } from './claims';
import { createHttpClient } from './client';
import { createRealQueueService, type QueueService } from './queue';

export interface ApiServices {
  readonly auth: AuthService;
  readonly queue: QueueService;
  readonly claims: ClaimsService;
}

export function createRealServices(apiOrigin: string): ApiServices {
  // The client asks the active auth service to refresh the token on a 401.
  const http = createHttpClient(apiOrigin, () => () => active.auth.refresh());
  return {
    auth: createRealAuthService(http),
    queue: createRealQueueService(http),
    claims: createRealClaimsService(http),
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
  get queue() {
    return active.queue;
  },
  get claims() {
    return active.claims;
  },
};

export { AppError, isAppError, toAppError } from './errors';
export type { AppErrorKind, AppErrorMessageKey, FieldError } from './errors';
export type { AuthService, SignInInput } from './auth';
export { QUEUE_PAGE_SIZE } from './queue';
export type { QueueQuery, QueueService, QueueSort } from './queue';
export type { ClaimsService, ResolveFlagInput } from './claims';
