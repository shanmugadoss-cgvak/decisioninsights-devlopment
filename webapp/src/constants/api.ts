/**
 * API resources, one service each (docs/04 §5, PRD §8.5). Each page adds the resources
 * it needs. Contract status: none of the adjudicator endpoints is backend-confirmed yet;
 * every shape is PROVISIONAL (docs/06 §1, §8).
 */
export const API_RESOURCES = ['auth', 'queue', 'claims'] as const;

export type ApiResource = (typeof API_RESOURCES)[number];

export type ApiMode = 'mock' | 'real';

/** Base path of the adjudicator BFF (docs/06 §2). */
export const API_BASE_PATH = '/api/v1/adjudicator';

/** Client timeout for every request (Spec §6.2). */
export const API_TIMEOUT_MS = 30_000;

/** Header carrying a new UUID on every request (FedRAMP AU-3, docs/04 §10.3). */
export const REQUEST_ID_HEADER = 'X-Request-Id';
