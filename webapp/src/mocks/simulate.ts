/**
 * Simulates network behaviour for mock services: a realistic delay, offline failures and
 * HTTP-style errors built with the same normaliser the real client uses, so screens see
 * identical AppErrors in both modes.
 */
import { createRequestId } from '@/api/client';
import { AppError, appErrorFromResponse } from '@/api/errors';
import { getMockScenario } from './scenario';

export interface MockOptions {
  /** Base delay in ms (VITE_MOCK_LATENCY_MS). 0 in unit tests. */
  readonly latencyMs: number;
  /** Clock, replaceable in tests. */
  readonly now: () => Date;
  /**
   * How long after Send to Claimant the fictional claimant answers
   * (VITE_MOCK_REFLECTION_REPLY_MS); 0 or absent: never.
   */
  readonly reflectionReplyMs?: number;
}

function wait(ms: number): Promise<void> {
  return ms <= 0 ? Promise.resolve() : new Promise((resolve) => setTimeout(resolve, ms));
}

function jittered(baseMs: number): number {
  if (baseMs <= 0) return 0;
  const slow = getMockScenario() === 'slow' ? 4 : 1;
  // ±30 % so loading states are visible but not predictable.
  return Math.round(baseMs * slow * (0.7 + Math.random() * 0.6));
}

/** An error as the API would return it (status + {"detail": ...} body). */
export function mockHttpError(status: number, body: unknown = null): AppError {
  return appErrorFromResponse(status, body, createRequestId());
}

/** Runs a mock operation after a simulated delay. "offline" fails every call. */
export async function simulate<T>(
  options: MockOptions,
  operation: () => T | Promise<T>,
): Promise<T> {
  await wait(jittered(options.latencyMs));
  if (getMockScenario() === 'offline') {
    throw new AppError({ kind: 'network', requestId: createRequestId() });
  }
  return operation();
}
