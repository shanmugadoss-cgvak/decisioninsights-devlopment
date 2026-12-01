import { afterEach, describe, expect, it } from 'vitest';
import { isAppError } from '@/api';
import { toQueueParams } from '@/api/queue';
import { queueClaims } from '../fixtures/provisional/queue';
import { setMockScenario } from '../scenario';
import { createMockQueueService, queryQueue, summarise } from './queue.mock';

const TZ = 'America/New_York';
// 10:00 AM in New York on 4 September 2026.
const NOW = new Date('2026-09-04T14:00:00Z');
const items = queueClaims(NOW, TZ).map(({ item }) => item);
const base = { tab: 'all' as const, page: 1 };
const run = (query: Parameters<typeof toQueueParams>[0]) =>
  queryQueue(items, toQueueParams(query), TZ);

afterEach(() => {
  setMockScenario('');
});

describe('mock queue: fixtures', () => {
  it('holds the eight prototype claimants, dated relative to today', () => {
    expect(items.map((item) => item.claimant.name)).toEqual([
      'Paul Nader',
      'Maria Garcia',
      'Robert Davis',
      'Linda Martinez',
      'David Wilson',
      'Nina Patel',
      'Marcus Brown',
      'Emily Chen',
    ]);
    // Paul Nader is due today at 4:00 PM New York time.
    expect(items[0]?.due_at).toBe('2026-09-04T20:00:00.000Z');
    // Only the last four SSN digits exist anywhere in the fixtures.
    expect(JSON.stringify(items)).not.toMatch(/\d{3}-\d{2}-\d{4}/);
  });
});

describe('mock queue: GET /queue', () => {
  it('pages by five with counts per tab', () => {
    const page = run(base);
    expect(page.items).toHaveLength(5);
    expect(page.total).toBe(8);
    expect(page.counts).toEqual({ all: 8, new: 3, in_progress: 3, completed: 2, pinned: 0 });
    expect(run({ ...base, page: 2 }).items).toHaveLength(3);
    // A page past the end returns the last page.
    expect(run({ ...base, page: 9 }).page).toBe(2);
  });

  it('filters by tab, search boxes and priority, with counts for the current filters', () => {
    expect(run({ ...base, tab: 'completed' }).items.map((item) => item.claimant.name)).toEqual([
      'Nina Patel',
      'Marcus Brown',
    ]);
    expect(run({ ...base, claimId: '0519' }).total).toBe(2);
    expect(run({ ...base, claimant: 'garcia' }).items[0]?.claimant.name).toBe('Maria Garcia');
    expect(run({ ...base, q: 'harbor' }).items[0]?.claimant.name).toBe('Emily Chen');
    expect(run({ ...base, q: 'in progress' }).total).toBe(3);
    const high = run({ ...base, priority: 'high' });
    expect(high.total).toBe(3);
    expect(high.counts.completed).toBe(1);
  });

  it('filters by due and filed dates in the agency time zone', () => {
    expect(run({ ...base, dueFrom: '2026-09-04', dueTo: '2026-09-04' }).total).toBe(2);
    expect(run({ ...base, filedFrom: '2026-09-02' }).total).toBe(3);
  });

  it('sorts Due as Today, Tomorrow, then by date; and reverses', () => {
    const due = run({ ...base, sort: { key: 'due', direction: 'asc' }, pageSize: 8 });
    expect(due.items.map((item) => item.claimant.name).slice(0, 4)).toEqual([
      'Marcus Brown',
      'Nina Patel',
      'Paul Nader',
      'Maria Garcia',
    ]);
    const confidence = run({ ...base, sort: { key: 'confidence', direction: 'desc' } });
    expect(confidence.items[0]?.confidence).toBe(95);
    const priority = run({ ...base, sort: { key: 'priority', direction: 'asc' } });
    expect(priority.items[0]?.priority).toBe('low');
    const name = run({ ...base, sort: { key: 'name', direction: 'asc' } });
    expect(name.items[0]?.claimant.name).toBe('David Wilson');
  });
});

describe('mock queue: summary', () => {
  it('agrees with the rows', () => {
    const claims = queueClaims(NOW, TZ);
    expect(summarise(claims, NOW, TZ)).toEqual({
      assigned: 8,
      due_today: 2,
      due_today_high_priority: 2,
      in_progress: 3,
      in_progress_avg_age_days: 2,
      completed_today: 1,
      last_completed_at: '2026-09-04T15:35:00.000Z',
    });
    expect(summarise([], NOW, TZ).last_completed_at).toBeNull();
  });
});

describe('mock queue service', () => {
  const service = () => createMockQueueService({ latencyMs: 0, now: () => NOW, timeZone: TZ });

  it('remembers pins for the session', async () => {
    const queue = service();
    await queue.pin('CLM-2024-0519-001198');
    const pinned = await queue.list({ tab: 'pinned', page: 1 });
    expect(pinned.rows.map((row) => row.claimantName)).toEqual(['Robert Davis']);
    expect(pinned.counts.pinned).toBe(1);
    await queue.unpin('CLM-2024-0519-001198');
    expect((await queue.list({ tab: 'pinned', page: 1 })).total).toBe(0);
  });

  it('answers 404 for an unknown claim', async () => {
    await expect(service().pin('nope')).rejects.toMatchObject({ kind: 'not_found' });
  });

  it.each([
    ['queue-error', 'server'],
    ['session-expired', 'unauthenticated'],
  ] as const)('scenario %s fails the reads with %s', async (scenario, kind) => {
    setMockScenario(scenario);
    const queue = service();
    const error: unknown = await queue.getSummary().catch((caught: unknown) => caught);
    expect(isAppError(error) && error.kind).toBe(kind);
    await expect(queue.list({ tab: 'all', page: 1 })).rejects.toMatchObject({ kind });
  });

  it('scenario queue-empty has no claims; pin-fails refuses pins', async () => {
    setMockScenario('queue-empty');
    const queue = service();
    expect((await queue.list({ tab: 'all', page: 1 })).total).toBe(0);
    expect((await queue.getSummary()).assigned).toBe(0);
    setMockScenario('pin-fails');
    await expect(queue.pin('CLM-2024-0520-001234')).rejects.toMatchObject({ kind: 'server' });
  });
});
