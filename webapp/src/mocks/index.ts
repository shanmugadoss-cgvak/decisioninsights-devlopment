/**
 * Mock layer entry point (docs/04 §8). Loaded only by src/main.tsx, and only when the build
 * uses mocks (VITE_API_MODE=mock or VITE_API_MOCK_RESOURCES). Production builds leave this
 * module out entirely (FedRAMP CM-7); scripts/check-no-mocks.mjs verifies it.
 */
import type { ApiServices } from '@/api';
import { config } from '@/config';
import type { ApiResource } from '@/constants/api';
import { setMockScenario } from './scenario';
import { createMockAuthService } from './services/auth.mock';
import { createMockClaimsService } from './services/claims.mock';
import { createMockQueueService } from './services/queue.mock';
import type { MockOptions } from './simulate';

/** Marker string the production bundle check looks for. Do not remove. */
export const MOCK_LAYER_MARKER = 'decisioninsights-mock-layer';

export interface MockSetup {
  readonly resources: readonly ApiResource[];
  readonly scenario: string;
  readonly latencyMs: number;
  /** How long after Send to Claimant the fictional claimant answers; 0 or absent: never. */
  readonly reflectionReplyMs?: number;
  readonly now?: () => Date;
  /** Agency time zone for mock dates (default: the configured one). */
  readonly timeZone?: string;
}

type Factory<K extends ApiResource> = (options: MockOptions, timeZone: string) => ApiServices[K];

const factories: { [K in ApiResource]: Factory<K> } = {
  auth: (options) => createMockAuthService(options),
  queue: (options, timeZone) => createMockQueueService({ ...options, timeZone }),
  claims: (options, timeZone) => createMockClaimsService({ ...options, timeZone }),
};

/** Builds mock services for the given resources. */
export function createMockServices(setup: MockSetup): Partial<ApiServices> {
  setMockScenario(setup.scenario);
  const options: MockOptions = {
    latencyMs: setup.latencyMs,
    now: setup.now ?? (() => new Date()),
    reflectionReplyMs: setup.reflectionReplyMs ?? 0,
  };
  const services: Partial<Record<ApiResource, unknown>> = {};
  for (const resource of setup.resources) {
    services[resource] = factories[resource](options, setup.timeZone ?? config.agencyTimeZone);
  }
  // Makes mock mode visible to developers and E2E tests (no data, no PII).
  document.documentElement.dataset.apiMode = MOCK_LAYER_MARKER;
  return services as Partial<ApiServices>;
}

export { MOCK_SCENARIOS, getMockScenario, setMockScenario } from './scenario';
export type { MockScenario } from './scenario';
