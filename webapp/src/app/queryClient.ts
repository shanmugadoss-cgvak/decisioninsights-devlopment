import { QueryClient } from '@tanstack/react-query';
import { isAppError, type AppError } from '@/api/errors';

// Every query and mutation goes through api/, which turns every failure into an AppError.
declare module '@tanstack/react-query' {
  interface Register {
    defaultError: AppError;
  }
}

/** How often the Dashboard data refreshes (docs/04 §7.1). */
export const QUEUE_REFRESH_MS = 60_000;

/**
 * Server-state cache (docs/04 §7.1, adapted from ClaimInsights). Idempotent reads retry
 * twice with backoff when the error is retryable; mutations never retry automatically
 * (the UI offers Retry). Each query sets its own refresh interval and focus refetch.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) => failureCount < 2 && isAppError(error) && error.retryable,
        refetchOnWindowFocus: false,
      },
      mutations: { retry: false },
    },
  });
}
