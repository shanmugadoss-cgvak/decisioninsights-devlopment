import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createHttpClient } from './client';
import { createRealQueueService, toQueueParams } from './queue';

const ORIGIN = 'https://api.test.example';
const BASE = `${ORIGIN}/api/v1/adjudicator`;
const server = setupServer();

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});
afterEach(() => {
  server.resetHandlers();
});
afterAll(() => {
  server.close();
});

const item = {
  claim_id: 'CLM-1',
  claimant: { id: 'cl-1', name: 'Paul Nader', ssn_last4: '4821' },
  priority: 'high',
  status: 'in_progress',
  due_at: '2026-09-04T20:00:00Z',
  filed_at: '2026-09-03T13:00:00Z',
  filed_on_time: true,
  issue_label: 'Availability (Medical)',
  benefit_week_ending: '2026-08-29T16:00:00Z',
  claim_amount: { amount: 486, currency: 'USD' },
  employer_name: 'Northstar Logistics',
  confidence: null,
  confidence_band: null,
  document_count: 4,
  latest_note: 'Medical evidence received',
  pinned: false,
};

const queue = () => createRealQueueService(createHttpClient(ORIGIN));

describe('real queue service (PROVISIONAL contract, docs/06 §4.2, G3)', () => {
  it('sends the documented query parameters and maps the page', async () => {
    let url: URL | null = null;
    server.use(
      http.get(`${BASE}/queue`, ({ request }) => {
        url = new URL(request.url);
        return HttpResponse.json({
          items: [item],
          page: 1,
          page_size: 5,
          total: 1,
          counts: { all: 1, new: 0, in_progress: 1, completed: 0, pinned: 0 },
        });
      }),
    );
    const page = await queue().list({
      tab: 'in_progress',
      claimant: '  Nader ',
      q: '',
      priority: 'high',
      filedFrom: '2026-08-05',
      sort: { key: 'due', direction: 'desc' },
      page: 1,
    });
    const sent = Object.fromEntries((url as URL | null)?.searchParams ?? []);
    expect(sent).toEqual({
      tab: 'in_progress',
      claimant: 'Nader',
      priority: 'high',
      filedFrom: '2026-08-05',
      sort: '-due',
      page: '1',
      pageSize: '5',
    });
    expect(page.rows[0]).toMatchObject({
      claimId: 'CLM-1',
      claimantName: 'Paul Nader',
      initials: 'PN',
      maskedSsn: 'XXX-XX-4821',
      confidence: null,
      claimAmount: 486,
    });
    expect(page.counts.inProgress).toBe(1);
  });

  it('maps the summary', async () => {
    server.use(
      http.get(`${BASE}/queue/summary`, () =>
        HttpResponse.json({
          assigned: 8,
          due_today: 2,
          due_today_high_priority: 1,
          in_progress: 3,
          in_progress_avg_age_days: 1.8,
          completed_today: 6,
          last_completed_at: '2026-09-04T15:35:00Z',
        }),
      ),
    );
    expect(await queue().getSummary()).toEqual({
      assigned: 8,
      dueToday: 2,
      dueTodayHighPriority: 1,
      inProgress: 3,
      inProgressAvgAgeDays: 1.8,
      completedToday: 6,
      lastCompletedAt: '2026-09-04T15:35:00Z',
    });
  });

  it('pins with PUT and unpins with DELETE, escaping the claim ID', async () => {
    const calls: string[] = [];
    server.use(
      http.put(`${BASE}/me/pinned-claims/:id`, ({ params }) => {
        calls.push(`PUT ${String(params.id)}`);
        return new HttpResponse(null, { status: 204 });
      }),
      http.delete(`${BASE}/me/pinned-claims/:id`, ({ params }) => {
        calls.push(`DELETE ${String(params.id)}`);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await queue().pin('CLM 1');
    await queue().unpin('CLM-2');
    expect(calls).toEqual(['PUT CLM 1', 'DELETE CLM-2']);
  });

  it('rejects a page that breaks the contract (a full SSN, for example)', async () => {
    server.use(
      http.get(`${BASE}/queue`, () =>
        HttpResponse.json({
          items: [{ ...item, claimant: { ...item.claimant, ssn_last4: '123-45-4821' } }],
          page: 1,
          page_size: 5,
          total: 1,
          counts: { all: 1, new: 0, in_progress: 1, completed: 0, pinned: 0 },
        }),
      ),
    );
    await expect(queue().list({ tab: 'all', page: 1 })).rejects.toMatchObject({
      kind: 'contract',
    });
  });

  it('refuses to build an invalid query', () => {
    expect(() => toQueueParams({ tab: 'all', page: 1, dueFrom: '09/01/2026' })).toThrow();
  });
});
