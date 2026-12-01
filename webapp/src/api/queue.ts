/**
 * Queue service for the Dashboard (docs/06 §4.2; DI-FR-DB-*). PROVISIONAL contract (gap G3).
 */
import type { AxiosInstance } from 'axios';
import {
  QueuePageSchema,
  QueueQuerySchema,
  QueueSummarySchema,
  type PriorityDto,
  type QueueQueryDto,
  type QueueSortKey,
  type QueueTab,
} from '@/types/api/queue';
import type { QueuePage, QueueSummary } from '@/types/models';
import { toQueuePage, toQueueSummary } from './mappers/queue';
import { buildRequest, parseResponse } from './parse';

/** Dashboard page size (PRD; the Spec's 10 is superseded — docs/06 §4.2). */
export const QUEUE_PAGE_SIZE = 5;

export interface QueueSort {
  readonly key: QueueSortKey;
  readonly direction: 'asc' | 'desc';
}

export interface QueueQuery {
  readonly tab: QueueTab;
  readonly claimId?: string;
  readonly claimant?: string;
  readonly q?: string;
  readonly priority?: PriorityDto;
  readonly dueFrom?: string;
  readonly dueTo?: string;
  readonly filedFrom?: string;
  readonly filedTo?: string;
  readonly sort?: QueueSort;
  readonly page: number;
  readonly pageSize?: number;
}

export interface QueueService {
  getSummary(): Promise<QueueSummary>;
  list(query: QueueQuery): Promise<QueuePage>;
  pin(claimId: string): Promise<void>;
  unpin(claimId: string): Promise<void>;
}

/** Builds the GET /queue query string, leaving out empty values. */
export function toQueueParams(query: QueueQuery): QueueQueryDto {
  const text = (value: string | undefined) => {
    const trimmed = value?.trim() ?? '';
    return trimmed === '' ? undefined : trimmed;
  };
  const params: Record<string, unknown> = {
    tab: query.tab,
    claimId: text(query.claimId),
    claimant: text(query.claimant),
    q: text(query.q),
    priority: query.priority,
    dueFrom: text(query.dueFrom),
    dueTo: text(query.dueTo),
    filedFrom: text(query.filedFrom),
    filedTo: text(query.filedTo),
    sort: query.sort ? `${query.sort.direction === 'desc' ? '-' : ''}${query.sort.key}` : undefined,
    page: query.page,
    pageSize: query.pageSize ?? QUEUE_PAGE_SIZE,
  };
  const defined = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined),
  );
  return buildRequest(QueueQuerySchema, defined as QueueQueryDto);
}

export function createRealQueueService(http: AxiosInstance): QueueService {
  const pinPath = (claimId: string) => `/me/pinned-claims/${encodeURIComponent(claimId)}`;
  return {
    async getSummary() {
      const response = await http.get('/queue/summary');
      return toQueueSummary(parseResponse(QueueSummarySchema, response.data));
    },
    async list(query) {
      // The claimant name travels in the query string to the API only (over HTTPS); it is
      // never put in the browser address bar (DI-FR-DB-03, DI-FR-DB-14).
      const response = await http.get('/queue', { params: toQueueParams(query) });
      return toQueuePage(parseResponse(QueuePageSchema, response.data));
    },
    async pin(claimId) {
      await http.put(pinPath(claimId));
    },
    async unpin(claimId) {
      await http.delete(pinPath(claimId));
    },
  };
}
