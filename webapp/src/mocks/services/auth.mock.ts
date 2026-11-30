/**
 * Mock authentication "server" (docs/04 §8). The session lives in memory, so a page reload
 * signs out in mock mode; with the real API the HttpOnly refresh cookie restores it.
 */
import type { AuthService } from '@/api/auth';
import { toUser } from '@/api/mappers/auth';
import { clearAccessToken, setAccessToken } from '@/api/token';
import type { User } from '@/types/models';
import { demoAccounts } from '../fixtures/provisional/auth';
import { getMockScenario } from '../scenario';
import { mockHttpError, simulate, type MockOptions } from '../simulate';

export function createMockAuthService(options: MockOptions): AuthService {
  let session: User | null = null;
  let tokenCount = 0;
  const issueToken = () => {
    tokenCount += 1;
    setAccessToken(`mock-access-token-${String(tokenCount)}`);
  };

  return {
    signIn: (input) =>
      simulate(options, () => {
        const scenario = getMockScenario();
        if (scenario === 'sign-in-locked') throw mockHttpError(423);
        if (scenario === 'sign-in-rate-limited') throw mockHttpError(429);
        const email = input.email.trim().toLowerCase();
        const account = demoAccounts.find(
          (candidate) => candidate.email === email && candidate.password === input.password,
        );
        if (scenario === 'sign-in-fails' || !account) {
          throw mockHttpError(401, { detail: 'Invalid credentials' });
        }
        session = toUser(account.user);
        issueToken();
        return session;
      }),
    restoreSession: () =>
      simulate(options, () => {
        if (session) issueToken();
        return session;
      }),
    refresh: () =>
      simulate(options, () => {
        if (!session) return false;
        issueToken();
        return true;
      }),
    signOut: () =>
      simulate(options, () => {
        session = null;
        clearAccessToken();
      }),
  };
}
