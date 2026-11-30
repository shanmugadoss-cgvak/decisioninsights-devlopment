/**
 * One error type for the whole app (docs/07 §3 AppError, docs/06 §2–§3).
 *
 * Every failure — from axios, from FastAPI {"detail": …} bodies, from the
 * { error: { code, message, details, traceId } } envelope or from the mock layer — becomes
 * an AppError. Screens show `messageKey` (a translation key with a safe, generic message)
 * and the request ID for support. Server text and submitted values are never shown or kept
 * (FedRAMP SI-11).
 */
import { isAxiosError } from 'axios';
import { REQUEST_ID_HEADER } from '@/constants/api';

export type AppErrorKind =
  | 'network'
  | 'timeout'
  | 'unauthenticated'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'precondition_failed'
  | 'validation'
  | 'rate_limited'
  | 'server'
  | 'contract'
  | 'unknown';

export interface FieldError {
  /** Field path without the "body" prefix, e.g. "email". */
  readonly field: string;
  /** Machine-readable issue type, e.g. "missing", "extra_forbidden". Never the submitted value. */
  readonly issue: string;
}

export interface AppErrorInit {
  kind: AppErrorKind;
  status?: number | null;
  fieldErrors?: readonly FieldError[];
  requestId?: string | null;
  /** Developer-facing note. Not shown to adjudicators. */
  detail?: string;
}

const MESSAGE_KEYS = {
  network: 'errors.network',
  timeout: 'errors.timeout',
  unauthenticated: 'errors.unauthenticated',
  forbidden: 'errors.forbidden',
  not_found: 'errors.notFound',
  conflict: 'errors.conflict',
  precondition_failed: 'errors.conflict',
  validation: 'errors.validation',
  rate_limited: 'errors.rateLimited',
  server: 'errors.server',
  contract: 'errors.server',
  unknown: 'errors.unknown',
} as const satisfies Record<AppErrorKind, string>;

export type AppErrorMessageKey = (typeof MESSAGE_KEYS)[AppErrorKind];

const RETRYABLE: ReadonlySet<AppErrorKind> = new Set(['network', 'timeout', 'server']);

export class AppError extends Error {
  override readonly name = 'AppError';
  readonly kind: AppErrorKind;
  readonly status: number | null;
  readonly fieldErrors: readonly FieldError[];
  readonly requestId: string | null;
  /** Translation key for a safe message (src/i18n/en/common.json → errors.*). */
  readonly messageKey: AppErrorMessageKey;
  /** True when trying again may succeed (idempotent GETs retry; mutations show Retry). */
  readonly retryable: boolean;

  constructor(init: AppErrorInit) {
    super(init.detail ?? init.kind);
    this.kind = init.kind;
    this.status = init.status ?? null;
    this.fieldErrors = init.fieldErrors ?? [];
    this.requestId = init.requestId ?? null;
    this.messageKey = MESSAGE_KEYS[init.kind];
    this.retryable = RETRYABLE.has(init.kind);
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

/** Maps an HTTP status to an error kind (docs/06 §3). */
export function kindFromStatus(status: number): AppErrorKind {
  if (status === 400 || status === 422) return 'validation';
  if (status === 401) return 'unauthenticated';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not_found';
  if (status === 409) return 'conflict';
  if (status === 412) return 'precondition_failed';
  if (status === 423 || status === 429) return 'rate_limited';
  if (status >= 500) return 'server';
  return 'unknown';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Reads field errors from either body format. Only the field path and the issue type are
 * kept — FastAPI's `input` and the envelope's `message` can echo personal data.
 */
function readFieldErrors(body: unknown): FieldError[] {
  if (!isRecord(body)) return [];
  const fieldErrors: FieldError[] = [];
  // FastAPI: {"detail": [{type, loc, msg, input}]}
  if (Array.isArray(body.detail)) {
    for (const item of body.detail) {
      if (!isRecord(item)) continue;
      const loc = Array.isArray(item.loc) ? item.loc : [];
      const path = loc
        .filter(
          (part): part is string | number => typeof part === 'string' || typeof part === 'number',
        )
        .filter((part, index) => !(index === 0 && part === 'body'))
        .join('.');
      fieldErrors.push({
        field: path,
        issue: typeof item.type === 'string' ? item.type : 'invalid',
      });
    }
  }
  // Envelope: {"error": {"details": [{field?, issue}]}}
  if (isRecord(body.error) && Array.isArray(body.error.details)) {
    for (const item of body.error.details) {
      if (!isRecord(item)) continue;
      fieldErrors.push({
        field: typeof item.field === 'string' ? item.field : '',
        issue: typeof item.issue === 'string' ? item.issue : 'invalid',
      });
    }
  }
  return fieldErrors;
}

function readTraceId(body: unknown): string | null {
  if (isRecord(body) && isRecord(body.error) && typeof body.error.traceId === 'string') {
    return body.error.traceId;
  }
  return null;
}

function readRequestId(headers: unknown): string | null {
  if (!isRecord(headers)) return null;
  const value = headers[REQUEST_ID_HEADER] ?? headers[REQUEST_ID_HEADER.toLowerCase()];
  return typeof value === 'string' ? value : null;
}

/** Builds an AppError from an HTTP status and body. Used by the HTTP client and the mocks. */
export function appErrorFromResponse(
  status: number,
  body: unknown,
  requestId: string | null,
): AppError {
  const fieldErrors = readFieldErrors(body);
  const statusKind = kindFromStatus(status);
  return new AppError({
    kind: fieldErrors.length > 0 && statusKind === 'unknown' ? 'validation' : statusKind,
    status,
    fieldErrors,
    requestId: readTraceId(body) ?? requestId,
  });
}

/** Converts anything thrown during an API call into an AppError. */
export function toAppError(error: unknown): AppError {
  if (isAppError(error)) return error;

  if (isAxiosError(error)) {
    const requestId = readRequestId(error.config?.headers);
    if (error.response) {
      return appErrorFromResponse(error.response.status, error.response.data, requestId);
    }
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return new AppError({ kind: 'timeout', requestId });
    }
    return new AppError({ kind: 'network', requestId });
  }

  return new AppError({ kind: 'unknown' });
}
