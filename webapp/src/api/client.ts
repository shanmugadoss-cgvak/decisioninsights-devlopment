/**
 * The single HTTP client (docs/04 §5, docs/08 §6). `api/` is the only code that calls
 * the network; components never import axios.
 *
 * - Base URL from VITE_API_BASE_URL plus /api/v1/adjudicator (no URLs in components).
 * - 30 s timeout.
 * - A new X-Request-Id UUID on every request (FedRAMP AU-3).
 * - Bearer token from memory when present.
 * - On a 401 (outside /auth/*), one silent token refresh, then the request is replayed
 *   once; if the refresh fails, the 401 is returned and the app signs out (IA-11).
 * - Every failure is converted to AppError.
 */
import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { API_BASE_PATH, API_TIMEOUT_MS, REQUEST_ID_HEADER } from '@/constants/api';
import { toAppError } from './errors';
import { getAccessToken } from './token';

export function createRequestId(): string {
  return crypto.randomUUID();
}

/** Called on a 401; resolves true when a new access token is in place. */
export type RefreshHandler = () => Promise<boolean>;

export function createHttpClient(
  apiOrigin: string,
  getRefreshHandler: () => RefreshHandler | null = () => null,
): AxiosInstance {
  const client = axios.create({
    baseURL: `${apiOrigin}${API_BASE_PATH}`,
    timeout: API_TIMEOUT_MS,
    withCredentials: false,
    headers: { Accept: 'application/json' },
  });
  const replayed = new WeakSet<InternalAxiosRequestConfig>();

  client.interceptors.request.use((request) => {
    request.headers.set(REQUEST_ID_HEADER, createRequestId());
    const token = getAccessToken();
    if (token) request.headers.set('Authorization', `Bearer ${token}`);
    return request;
  });

  client.interceptors.response.use(
    (response) => response,
    async (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 401 && error.config) {
        const request = error.config;
        const isAuthCall = (request.url ?? '').startsWith('/auth/');
        const refresh = getRefreshHandler();
        if (!isAuthCall && refresh && !replayed.has(request)) {
          replayed.add(request);
          if (await refresh()) return client.request(request);
        }
      }
      return Promise.reject(toAppError(error));
    },
  );

  return client;
}
