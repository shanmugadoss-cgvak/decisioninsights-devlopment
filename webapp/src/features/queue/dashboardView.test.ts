import { describe, expect, it } from 'vitest';
import {
  defaultFiledRange,
  defaultPanelFilters,
  filedRangeDays,
  readView,
  writeView,
} from './dashboardView';

const NOW = new Date('2026-09-04T14:00:00Z');

describe('Dashboard view in the URL (DI-FR-DB-14)', () => {
  it('defaults to All Claims, page 1, no sort and the last 30 days filed', () => {
    const view = readView(new URLSearchParams(), NOW);
    expect(view).toEqual({
      tab: 'all',
      filters: {
        priority: '',
        dueFrom: '',
        dueTo: '',
        filedFrom: '2026-08-05',
        filedTo: '2026-09-04',
      },
      sort: null,
      page: 1,
    });
    expect(writeView(view, NOW).toString()).toBe('');
    expect(filedRangeDays(view.filters)).toBe(30);
  });

  it('round-trips tab, filters, sort and page', () => {
    const view = {
      tab: 'pinned' as const,
      filters: { ...defaultPanelFilters(NOW), priority: 'high' as const, dueFrom: '2026-09-01' },
      sort: { key: 'due' as const, direction: 'desc' as const },
      page: 2,
    };
    const params = writeView(view, NOW);
    expect(params.toString()).toBe('tab=pinned&priority=high&dueFrom=2026-09-01&sort=-due&page=2');
    expect(readView(params, NOW)).toEqual(view);
  });

  it('keeps a deliberately cleared filed range (label shows 0 days)', () => {
    const cleared = { ...defaultPanelFilters(NOW), filedFrom: '', filedTo: '' };
    const params = writeView({ tab: 'all', filters: cleared, sort: null, page: 1 }, NOW);
    const view = readView(params, NOW);
    expect(view.filters.filedFrom).toBe('');
    expect(filedRangeDays(view.filters)).toBe(0);
  });

  it('ignores unknown or invalid values', () => {
    const view = readView(
      new URLSearchParams('tab=secret&priority=urgent&sort=-ssn&page=-3&dueFrom=tomorrow'),
      NOW,
    );
    expect(view.tab).toBe('all');
    expect(view.filters.priority).toBe('');
    expect(view.filters.dueFrom).toBe('');
    expect(view.sort).toBeNull();
    expect(view.page).toBe(1);
  });

  it('has no place for search text: names never reach the URL', () => {
    const params = writeView(readView(new URLSearchParams('claimant=Paul%20Nader&q=x'), NOW), NOW);
    expect(params.toString()).toBe('');
  });

  it('works out the default range in New York time', () => {
    // 11:30 PM on 3 Sep in New York is already 4 Sep in UTC.
    expect(defaultFiledRange(new Date('2026-09-04T03:30:00Z'))).toEqual({
      filedFrom: '2026-08-04',
      filedTo: '2026-09-03',
    });
  });
});
