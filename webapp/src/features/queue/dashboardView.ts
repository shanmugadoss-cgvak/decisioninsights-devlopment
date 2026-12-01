/**
 * The Dashboard view kept in the address bar (DI-FR-DB-14; docs/04 §6): tab, filters, sort
 * and page, so Refresh, Back and shared links keep the view. The three search boxes are
 * NOT in the URL: they can hold a claimant's name (no personal data in URLs, docs/07 §7);
 * they live in memory only.
 */
import { TZDate } from '@date-fns/tz';
import { differenceInCalendarDays, format, parseISO, subDays } from 'date-fns';
import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { QueueSort } from '@/api';
import { config } from '@/config';
import {
  PRIORITIES,
  QUEUE_SORT_KEYS,
  QUEUE_TABS,
  type PriorityDto,
  type QueueSortKey,
  type QueueTab,
} from '@/types/api/queue';

/** The prototype's default filed range: the last 30 days (prototype-new.js 557–563). */
export const DEFAULT_FILED_RANGE_DAYS = 30;

export interface PanelFilters {
  readonly priority: PriorityDto | '';
  readonly dueFrom: string;
  readonly dueTo: string;
  readonly filedFrom: string;
  readonly filedTo: string;
}

export interface DashboardView {
  readonly tab: QueueTab;
  readonly filters: PanelFilters;
  readonly sort: QueueSort | null;
  readonly page: number;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The default filed range, today minus 30 days to today, in the agency time zone. */
export function defaultFiledRange(
  now: Date = new Date(),
  timeZone = config.agencyTimeZone,
): { filedFrom: string; filedTo: string } {
  const today = new TZDate(now, timeZone);
  return {
    filedFrom: format(subDays(today, DEFAULT_FILED_RANGE_DAYS), 'yyyy-MM-dd'),
    filedTo: format(today, 'yyyy-MM-dd'),
  };
}

export function defaultPanelFilters(now?: Date): PanelFilters {
  return { priority: '', dueFrom: '', dueTo: '', ...defaultFiledRange(now) };
}

/** "Claims from last n days": the days between the two filed dates, 0 when one is empty. */
export function filedRangeDays(filters: PanelFilters): number {
  if (!DATE.test(filters.filedFrom) || !DATE.test(filters.filedTo)) return 0;
  return Math.max(
    0,
    differenceInCalendarDays(parseISO(filters.filedTo), parseISO(filters.filedFrom)),
  );
}

function pick<T extends string>(value: string | null, allowed: readonly T[]): T | undefined {
  return allowed.find((item) => item === value);
}

function date(params: URLSearchParams, name: string, fallback: string): string {
  // Absent → the default; present but empty → deliberately cleared.
  if (!params.has(name)) return fallback;
  const value = params.get(name) ?? '';
  return value === '' || DATE.test(value) ? value : fallback;
}

/** Reads the view from the query string; unknown or invalid values fall back to defaults. */
export function readView(params: URLSearchParams, now?: Date): DashboardView {
  const defaults = defaultPanelFilters(now);
  const sortRaw = params.get('sort') ?? '';
  const descending = sortRaw.startsWith('-');
  const sortKey = pick<QueueSortKey>(descending ? sortRaw.slice(1) : sortRaw, QUEUE_SORT_KEYS);
  const page = Number(params.get('page') ?? '1');
  return {
    tab: pick(params.get('tab'), QUEUE_TABS) ?? 'all',
    filters: {
      priority: pick(params.get('priority'), PRIORITIES) ?? '',
      dueFrom: date(params, 'dueFrom', ''),
      dueTo: date(params, 'dueTo', ''),
      filedFrom: date(params, 'filedFrom', defaults.filedFrom),
      filedTo: date(params, 'filedTo', defaults.filedTo),
    },
    sort: sortKey ? { key: sortKey, direction: descending ? 'desc' : 'asc' } : null,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

/** Writes the view; default values are left out to keep links short. */
export function writeView(view: DashboardView, now?: Date): URLSearchParams {
  const defaults = defaultPanelFilters(now);
  const params = new URLSearchParams();
  if (view.tab !== 'all') params.set('tab', view.tab);
  if (view.filters.priority !== '') params.set('priority', view.filters.priority);
  if (view.filters.dueFrom !== '') params.set('dueFrom', view.filters.dueFrom);
  if (view.filters.dueTo !== '') params.set('dueTo', view.filters.dueTo);
  if (view.filters.filedFrom !== defaults.filedFrom)
    params.set('filedFrom', view.filters.filedFrom);
  if (view.filters.filedTo !== defaults.filedTo) params.set('filedTo', view.filters.filedTo);
  if (view.sort) params.set('sort', `${view.sort.direction === 'desc' ? '-' : ''}${view.sort.key}`);
  if (view.page !== 1) params.set('page', String(view.page));
  return params;
}

/** The view from the URL, and a function to change it (new history entry unless `replace`). */
export function useDashboardView(): readonly [
  DashboardView,
  (change: Partial<DashboardView>, options?: { readonly replace?: boolean }) => void,
] {
  const [params, setParams] = useSearchParams();
  const key = params.toString();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the string is the identity.
  const view = useMemo(() => readView(params), [key]);
  const update = useCallback(
    (change: Partial<DashboardView>, options?: { readonly replace?: boolean }) => {
      setParams((previous) => writeView({ ...readView(previous), ...change }), {
        replace: options?.replace ?? false,
      });
    },
    [setParams],
  );
  return [view, update] as const;
}
