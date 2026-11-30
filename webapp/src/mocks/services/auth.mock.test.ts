import { afterEach, describe, expect, it } from 'vitest';
import { clearAccessToken, getAccessToken } from '@/api/token';
import { demoAccounts } from '../fixtures/provisional/auth';
import { setMockScenario } from '../scenario';
import { createMockAuthService } from './auth.mock';

const options = { latencyMs: 0, now: () => new Date() };
const adjudicator = demoAccounts.find((account) => account.kind === 'adjudicator');
const claimant = demoAccounts.find((account) => account.kind === 'claimant');
if (!adjudicator || !claimant) throw new Error('Demo accounts missing.');

afterEach(() => {
  setMockScenario('');
  clearAccessToken();
});

describe('mock auth server', () => {
  it('signs in the demo adjudicator and issues an in-memory token', async () => {
    const auth = createMockAuthService(options);
    const user = await auth.signIn({ email: adjudicator.email, password: adjudicator.password });
    expect(user.roles).toContain('adjudicator');
    expect(getAccessToken()).toMatch(/^mock-access-token-/);
    expect(await auth.restoreSession()).toEqual(user);
    expect(await auth.refresh()).toBe(true);
  });

  it('signs in the demo claimant without the adjudicator role', async () => {
    const auth = createMockAuthService(options);
    const user = await auth.signIn({ email: claimant.email, password: claimant.password });
    expect(user.roles).not.toContain('adjudicator');
  });

  it('rejects unknown credentials with 401', async () => {
    const auth = createMockAuthService(options);
    await expect(
      auth.signIn({ email: adjudicator.email, password: 'wrong' }),
    ).rejects.toMatchObject({ kind: 'unauthenticated', status: 401 });
  });

  it.each([
    ['sign-in-fails', 401, 'unauthenticated'],
    ['sign-in-locked', 423, 'rate_limited'],
    ['sign-in-rate-limited', 429, 'rate_limited'],
  ] as const)('scenario %s fails sign-in with %i', async (scenario, status, kind) => {
    setMockScenario(scenario);
    const auth = createMockAuthService(options);
    await expect(
      auth.signIn({ email: adjudicator.email, password: adjudicator.password }),
    ).rejects.toMatchObject({ status, kind });
  });

  it('fails every call when offline', async () => {
    setMockScenario('offline');
    const auth = createMockAuthService(options);
    await expect(auth.restoreSession()).rejects.toMatchObject({ kind: 'network' });
  });

  it('ends the session on sign-out', async () => {
    const auth = createMockAuthService(options);
    await auth.signIn({ email: adjudicator.email, password: adjudicator.password });
    await auth.signOut();
    expect(getAccessToken()).toBeNull();
    expect(await auth.restoreSession()).toBeNull();
    expect(await auth.refresh()).toBe(false);
  });

  it('rejects an unknown scenario name', () => {
    expect(() => {
      setMockScenario('nope');
    }).toThrow(/Unknown mock scenario/);
  });
});
