/**
 * Mock queue "server" for the Dashboard (docs/04 §8, docs/06 §4.2). It reproduces what the
 * API is expected to do: search, filters, tabs with counts for the current filters, sorting,
 * pages of five and pins saved per adjudicator (in memory here). The summary cards are
 * worked out from the same claims, so the numbers always agree with the table.
 */
import { toQueueParams, type QueueService } from '@/api/queue';
import { toQueuePage, toQueueSummary } from '@/api/mappers/queue';
import type { QueueItemDto, QueuePageDto, QueueQueryDto } from '@/types/api/queue';
import { agencyDate, agencyDayDifference, formatConfidence } from '@/utils/format';
import { queueClaims, type MockQueueClaim } from '../fixtures/provisional/queue';
import { getMockScenario } from '../scenario';
import { mockHttpError, simulate, type MockOptions } from '../simulate';

const PRIORITY_ORDER = { high: 3, medium: 2, low: 1 } as const;
const STATUS_ORDER = { new: 1, in_progress: 2, completed: 3 } as const;
const PRIORITY_LABEL = { high: 'High', medium: 'Medium', low: 'Low' } as const;
const STATUS_LABEL = { new: 'New', in_progress: 'In Progress', completed: 'Completed' } as const;

export interface MockQueueOptions extends MockOptions {
  /** Agency time zone for "today" and the date filters. */
  readonly timeZone: string;
}

function contains(haystack: string, needle: string | undefined): boolean {
  return needle === undefined || haystack.toLowerCase().includes(needle.toLowerCase());
}

function inRange(day: string, from: string | undefined, to: string | undefined): boolean {
  return (from === undefined || day >= from) && (to === undefined || day <= to);
}

function sortValue(item: QueueItemDto, key: string): number | string {
  switch (key) {
    case 'name':
      return item.claimant.name.toLowerCase();
    case 'claimId':
      return item.claim_id.toLowerCase();
    case 'priority':
      return PRIORITY_ORDER[item.priority];
    case 'status':
      return STATUS_ORDER[item.status];
    // An instant sorts Today, then Tomorrow, then later dates (DI-FR-DB-08).
    case 'due':
      return item.due_at;
    default:
      return item.confidence ?? -1;
  }
}

/** Applies a GET /queue query to the claims, as the API would. */
export function queryQueue(
  items: readonly QueueItemDto[],
  query: QueueQueryDto,
  timeZone: string,
): QueuePageDto {
  const filtered = items.filter((item) => {
    const general = [
      item.claim_id,
      item.claimant.name,
      PRIORITY_LABEL[item.priority],
      STATUS_LABEL[item.status],
      item.issue_label,
      item.employer_name,
      formatConfidence(item.confidence),
    ].join(' ');
    return (
      contains(item.claim_id, query.claimId) &&
      contains(item.claimant.name, query.claimant) &&
      contains(general, query.q) &&
      (query.priority === undefined || item.priority === query.priority) &&
      inRange(agencyDate(item.due_at, timeZone), query.dueFrom, query.dueTo) &&
      inRange(agencyDate(item.filed_at, timeZone), query.filedFrom, query.filedTo)
    );
  });

  const counts = {
    all: filtered.length,
    new: filtered.filter((item) => item.status === 'new').length,
    in_progress: filtered.filter((item) => item.status === 'in_progress').length,
    completed: filtered.filter((item) => item.status === 'completed').length,
    pinned: filtered.filter((item) => item.pinned).length,
  };

  const inTab = filtered.filter((item) => {
    if (query.tab === 'all') return true;
    if (query.tab === 'pinned') return item.pinned;
    return item.status === query.tab;
  });

  const sorted = [...inTab];
  if (query.sort) {
    const descending = query.sort.startsWith('-');
    const key = descending ? query.sort.slice(1) : query.sort;
    sorted.sort((a, b) => {
      const left = sortValue(a, key);
      const right = sortValue(b, key);
      const order =
        typeof left === 'number' && typeof right === 'number'
          ? left - right
          : String(left).localeCompare(String(right));
      return descending ? -order : order;
    });
  }

  const lastPage = Math.max(1, Math.ceil(sorted.length / query.pageSize));
  const page = Math.min(query.page, lastPage);
  const start = (page - 1) * query.pageSize;
  return {
    items: sorted.slice(start, start + query.pageSize),
    page,
    page_size: query.pageSize,
    total: sorted.length,
    counts,
  };
}

/** The summary cards, worked out from the claims (DI-FR-DB-02). */
export function summarise(claims: readonly MockQueueClaim[], now: Date, timeZone: string) {
  const open = claims.filter(({ item }) => item.status !== 'completed');
  const dueToday = open.filter(({ item }) => agencyDayDifference(item.due_at, now, timeZone) === 0);
  const inProgress = claims.filter(({ item }) => item.status === 'in_progress');
  const ages = inProgress.map(({ item }) => agencyDayDifference(now, item.filed_at, timeZone));
  const completedToday = claims
    .map(({ completedAt }) => completedAt)
    .filter((at): at is string => at !== null && agencyDayDifference(at, now, timeZone) === 0)
    .sort();
  const averageAge =
    ages.length === 0
      ? 0
      : Math.round((ages.reduce((sum, age) => sum + age, 0) / ages.length) * 10) / 10;

  return {
    assigned: claims.length,
    due_today: dueToday.length,
    due_today_high_priority: dueToday.filter(({ item }) => item.priority === 'high').length,
    in_progress: inProgress.length,
    in_progress_avg_age_days: averageAge,
    completed_today: completedToday.length,
    last_completed_at: completedToday.at(-1) ?? null,
  };
}

export function createMockQueueService(options: MockQueueOptions): QueueService {
  // The claims are created once, at the first call, so "today" matches the first load.
  let claims: MockQueueClaim[] | null = null;
  const all = () => {
    claims ??= queueClaims(options.now(), options.timeZone);
    return claims;
  };

  function failIfScenario() {
    const scenario = getMockScenario();
    // The session can't be renewed: every data call answers 401 after the refresh failed.
    if (scenario === 'session-expired') throw mockHttpError(401);
    if (scenario === 'queue-error') throw mockHttpError(500);
  }

  function setPinned(claimId: string, pinned: boolean) {
    if (getMockScenario() === 'pin-fails') throw mockHttpError(500);
    const claim = all().find(({ item }) => item.claim_id === claimId);
    if (!claim) throw mockHttpError(404);
    claims = all().map((entry) =>
      entry === claim ? { ...entry, item: { ...entry.item, pinned } } : entry,
    );
  }

  return {
    getSummary: () =>
      simulate(options, () => {
        failIfScenario();
        const source = getMockScenario() === 'queue-empty' ? [] : all();
        return toQueueSummary(summarise(source, options.now(), options.timeZone));
      }),
    list: (query) =>
      simulate(options, () => {
        failIfScenario();
        const items = getMockScenario() === 'queue-empty' ? [] : all().map(({ item }) => item);
        return toQueuePage(queryQueue(items, toQueueParams(query), options.timeZone));
      }),
    pin: (claimId) =>
      simulate(options, () => {
        setPinned(claimId, true);
      }),
    unpin: (claimId) =>
      simulate(options, () => {
        setPinned(claimId, false);
      }),
  };
}
