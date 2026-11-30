/**
 * Mock layer entry point (docs/04 §8). Loaded only by src/main.tsx, and only when the build
 * uses mocks (VITE_API_MODE=mock or VITE_API_MOCK_RESOURCES). Production builds leave this
 * module out entirely (FedRAMP CM-7); scripts/check-no-mocks.mjs verifies it.
 */
import type { ApiServices } from '@/api';
import type { ApiResource } from '@/constants/api';
import { setMockScenario } from './scenario';
import { createMockAuthService } from './services/auth.mock';
import type { MockOptions } from './simulate';

/** Marker string the production bundle check looks for. Do not remove. */
export const MOCK_LAYER_MARKER = 'decisioninsights-mock-layer';

export interface MockSetup {
  readonly resources: readonly ApiResource[];
  readonly scenario: string;
  readonly latencyMs: number;
  readonly now?: () => Date;
}

const factories: { [K in ApiResource]: (options: MockOptions) => ApiServices[K] } = {
  auth: createMockAuthService,
};

/** Builds mock services for the given resources. */
export function createMockServices(setup: MockSetup): Partial<ApiServices> {
  setMockScenario(setup.scenario);
  const options: MockOptions = {
    latencyMs: setup.latencyMs,
    now: setup.now ?? (() => new Date()),
  };
  const services: Partial<Record<ApiResource, unknown>> = {};
  for (const resource of setup.resources) {
    services[resource] = factories[resource](options);
  }
  // Makes mock mode visible to developers and E2E tests (no data, no PII).
  document.documentElement.dataset.apiMode = MOCK_LAYER_MARKER;
  return services as Partial<ApiServices>;
}

export { DemoAccounts } from './dev/DemoAccounts';
export { MOCK_SCENARIOS, getMockScenario, setMockScenario } from './scenario';
export type { MockScenario } from './scenario';
