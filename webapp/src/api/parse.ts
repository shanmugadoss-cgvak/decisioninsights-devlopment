import type { z } from 'zod';
import { AppError } from './errors';

/**
 * Validates an API response against its contract schema. A mismatch means the backend
 * contract changed: it becomes an AppError of kind "contract" (shown as a generic error)
 * and is triaged with the backend developer, never patched silently (docs/09 §2).
 */
export function parseResponse<S extends z.ZodType>(
  schema: S,
  data: unknown,
  requestId: string | null = null,
): z.infer<S> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new AppError({
      kind: 'contract',
      requestId,
      detail: `Response does not match the contract: ${result.error.issues
        .map((issue) => issue.path.join('.') || '(root)')
        .join(', ')}`,
    });
  }
  return result.data;
}

/**
 * Validates a request body before it is sent. Failing here is a programming error (the UI
 * built an invalid body); the server would reject it anyway (extra_forbidden, SI-10).
 */
export function buildRequest<S extends z.ZodType>(schema: S, body: z.input<S>): z.infer<S> {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new AppError({
      kind: 'validation',
      fieldErrors: result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        issue: issue.code,
      })),
      detail: 'Request body does not match the contract.',
    });
  }
  return result.data;
}
