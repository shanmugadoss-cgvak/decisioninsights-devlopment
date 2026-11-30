import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { describe, expect, it } from 'vitest';
import { AppError, appErrorFromResponse, isAppError, kindFromStatus, toAppError } from './errors';

function axiosError(status: number | null, data: unknown = null, code?: string): AxiosError {
  const config = {
    headers: new AxiosHeaders({ 'X-Request-Id': 'req-1' }),
  } as InternalAxiosRequestConfig;
  const response =
    status === null ? undefined : { status, data, statusText: '', headers: {}, config };
  return new AxiosError('failed', code, config, null, response);
}

describe('kindFromStatus', () => {
  it.each([
    [400, 'validation'],
    [401, 'unauthenticated'],
    [403, 'forbidden'],
    [404, 'not_found'],
    [409, 'conflict'],
    [412, 'precondition_failed'],
    [422, 'validation'],
    [423, 'rate_limited'],
    [429, 'rate_limited'],
    [500, 'server'],
    [503, 'server'],
    [418, 'unknown'],
  ] as const)('maps %i to %s', (status, kind) => {
    expect(kindFromStatus(status)).toBe(kind);
  });
});

describe('appErrorFromResponse', () => {
  it('keeps only field paths and issue types from FastAPI errors (no input echo)', () => {
    const error = appErrorFromResponse(
      422,
      { detail: [{ type: 'missing', loc: ['body', 'email'], msg: 'x', input: 'secret@x.y' }] },
      'req-2',
    );
    expect(error.kind).toBe('validation');
    expect(error.fieldErrors).toEqual([{ field: 'email', issue: 'missing' }]);
    expect(JSON.stringify(error)).not.toContain('secret@x.y');
    expect(error.requestId).toBe('req-2');
  });

  it('reads the error envelope and prefers its traceId', () => {
    const error = appErrorFromResponse(
      409,
      {
        error: {
          code: 'locked',
          message: 'm',
          details: [{ field: 'x', issue: 'y' }],
          traceId: 't-9',
        },
      },
      'req-3',
    );
    expect(error.kind).toBe('conflict');
    expect(error.fieldErrors).toEqual([{ field: 'x', issue: 'y' }]);
    expect(error.requestId).toBe('t-9');
  });

  it('gives a safe message key and a retry hint', () => {
    expect(appErrorFromResponse(500, null, null).retryable).toBe(true);
    expect(appErrorFromResponse(401, null, null).messageKey).toBe('errors.unauthenticated');
    expect(appErrorFromResponse(429, null, null).messageKey).toBe('errors.rateLimited');
  });
});

describe('toAppError', () => {
  it('returns AppErrors unchanged', () => {
    const original = new AppError({ kind: 'server' });
    expect(toAppError(original)).toBe(original);
  });

  it('converts HTTP, timeout and network failures', () => {
    const http = toAppError(axiosError(404));
    expect(http.kind).toBe('not_found');
    expect(http.requestId).toBe('req-1');
    expect(toAppError(axiosError(null, null, 'ECONNABORTED')).kind).toBe('timeout');
    expect(toAppError(axiosError(null)).kind).toBe('network');
  });

  it('converts anything else to unknown', () => {
    const error = toAppError(new Error('boom'));
    expect(isAppError(error)).toBe(true);
    expect(error.kind).toBe('unknown');
  });
});
