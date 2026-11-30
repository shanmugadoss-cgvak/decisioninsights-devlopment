/**
 * Authentication service (docs/04 §9; DI-FR-LG-02, LG-06, LG-07). PROVISIONAL contract
 * (docs/06 §4.1, gap G2). JWT now; agency OIDC replaces this module at MVP behind the
 * same AuthService interface, so screens and guards don't change.
 *
 * The access token is kept in memory (./token.ts). Only /auth/* calls send cookies,
 * because the refresh token is an HttpOnly cookie set by the server.
 */
import type { AxiosInstance } from 'axios';
import {
  AdjudicatorSchema,
  LoginRequestSchema,
  LoginResponseSchema,
  RefreshResponseSchema,
} from '@/types/api/auth';
import type { User } from '@/types/models';
import { isAppError } from './errors';
import { toUser } from './mappers/auth';
import { buildRequest, parseResponse } from './parse';
import { clearAccessToken, setAccessToken } from './token';

export interface SignInInput {
  readonly email: string;
  readonly password: string;
}

export interface AuthService {
  /** Signs in and keeps the access token in memory. */
  signIn(input: SignInInput): Promise<User>;
  /** Silent session restore on app load. Resolves null when there is no session. */
  restoreSession(): Promise<User | null>;
  /** Gets a new access token with the refresh cookie. Resolves false when that fails. */
  refresh(): Promise<boolean>;
  /** Ends the session on the server; the token is cleared even if the call fails. */
  signOut(): Promise<void>;
}

export function createRealAuthService(http: AxiosInstance): AuthService {
  const withCookies = { withCredentials: true };

  async function refresh(): Promise<boolean> {
    try {
      const response = await http.post('/auth/refresh', undefined, withCookies);
      const { access_token } = parseResponse(RefreshResponseSchema, response.data);
      setAccessToken(access_token);
      return true;
    } catch {
      clearAccessToken();
      return false;
    }
  }

  return {
    async signIn(input) {
      const body = buildRequest(LoginRequestSchema, {
        email: input.email.trim(),
        password: input.password,
      });
      const response = await http.post('/auth/login', body, withCookies);
      const data = parseResponse(LoginResponseSchema, response.data);
      setAccessToken(data.access_token);
      return toUser(data.user);
    },
    async restoreSession() {
      if (!(await refresh())) return null;
      try {
        const response = await http.get('/me');
        return toUser(parseResponse(AdjudicatorSchema, response.data));
      } catch (error) {
        if (isAppError(error) && error.kind === 'unauthenticated') return null;
        throw error;
      }
    },
    refresh,
    async signOut() {
      try {
        await http.post('/auth/logout', undefined, withCookies);
      } finally {
        clearAccessToken();
      }
    },
  };
}
