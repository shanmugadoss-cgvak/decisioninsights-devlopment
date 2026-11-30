/**
 * Mock scenarios for the golden path and the negative paths (docs/09 §4.2). Chosen with
 * VITE_MOCK_SCENARIO (development only) or setMockScenario() in tests.
 * Each page adds the scenarios it needs.
 */
export const MOCK_SCENARIOS = {
  default: 'Golden path: everything succeeds.',
  slow: 'Golden path with four times the usual delay (loading states).',
  offline: 'Every call fails as if the network were down.',
  'sign-in-fails': 'Sign in fails with 401 (wrong email or password).',
  'sign-in-locked': 'Sign in fails with 423 (account locked).',
  'sign-in-rate-limited': 'Sign in fails with 429 (too many attempts).',
} as const;

export type MockScenario = keyof typeof MOCK_SCENARIOS;

export function isMockScenario(value: string): value is MockScenario {
  return Object.hasOwn(MOCK_SCENARIOS, value);
}

let current: MockScenario = 'default';

export function getMockScenario(): MockScenario {
  return current;
}

/** Sets the scenario. An empty value means "default"; an unknown value is an error. */
export function setMockScenario(value: string): void {
  const name = value.trim() === '' ? 'default' : value.trim();
  if (!isMockScenario(name)) {
    throw new Error(
      `Unknown mock scenario "${name}". Use one of: ${Object.keys(MOCK_SCENARIOS).join(', ')}.`,
    );
  }
  current = name;
}
