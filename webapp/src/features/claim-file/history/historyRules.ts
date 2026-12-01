/**
 * Claimant History rules (docs/03 §13; DI-FR-HI-02 … 12; prototype prototype-new.js
 * 1056–1256): the default view, Reset, the field texts, the summary, and the picks that
 * follow the benefit years and issue types.
 */
import type { HistoryDecision, HistoryFilters, HistoryOptions } from '@/types/models';

/** No filter, newest first: the first request, which brings the filter lists. */
export const EMPTY_FILTERS: HistoryFilters = {
  benefitYears: [],
  weeks: [],
  issues: [],
  match: 'any',
  subIssues: [],
  decisions: [],
  discrepancies: [],
  finalDecisions: [],
  adjudicators: [],
  sort: 'newest',
};

const DEFAULT_WEEKS = 5;

/** The current benefit year and its latest five weeks (DI-FR-HI-02 … 04). */
export function defaultFilters(options: HistoryOptions, sort: HistoryFilters['sort'] = 'newest') {
  const current = options.benefitYears.find((year) => year.current)?.key;
  const years = current === undefined ? [] : [current];
  const weeks = options.weeks
    .filter((week) => week.benefitYear === current)
    .map((week) => week.weekEnding)
    .sort((a, b) => b.localeCompare(a))
    .slice(0, DEFAULT_WEEKS);
  return { ...EMPTY_FILTERS, benefitYears: years, weeks, sort };
}

const sameSet = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((value) => b.includes(value));

/** Reset filters is greyed out at the default view; Sort by doesn't count (DI-FR-HI-02). */
export function isDefaultView(filters: HistoryFilters, options: HistoryOptions): boolean {
  const defaults = defaultFilters(options);
  return (
    sameSet(filters.benefitYears, defaults.benefitYears) &&
    sameSet(filters.weeks, defaults.weeks) &&
    activeFilterCount(filters) === 0
  );
}

/** How many filters besides the dates are on ("1 filter on"). */
export function activeFilterCount(filters: HistoryFilters): number {
  return [
    filters.issues,
    filters.subIssues,
    filters.decisions,
    filters.discrepancies,
    filters.finalDecisions,
    filters.adjudicators,
  ].filter((list) => list.length > 0).length;
}

const toggle = <T>(list: readonly T[], value: T): T[] =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

/** Picks or drops a benefit year; its weeks go when it goes (DI-FR-HI-03). */
export function toggleBenefitYear(
  filters: HistoryFilters,
  key: string,
  options: HistoryOptions,
): HistoryFilters {
  const benefitYears = toggle(filters.benefitYears, key);
  const yearOf = new Map(options.weeks.map((week) => [week.weekEnding, week.benefitYear]));
  const weeks = filters.weeks.filter((week) => benefitYears.includes(yearOf.get(week) ?? ''));
  return { ...filters, benefitYears, weeks };
}

/** Picks or drops an issue type; its sub-issues go when it goes; Match only for 2+ (DI-FR-HI-05, -06). */
export function toggleIssueType(
  filters: HistoryFilters,
  type: string,
  options: HistoryOptions,
): HistoryFilters {
  const issues = toggle(filters.issues, type);
  const allowed = options.issueTypes
    .filter((issue) => issues.includes(issue.type))
    .flatMap((issue) => issue.subIssues);
  return {
    ...filters,
    issues,
    subIssues: filters.subIssues.filter((sub) => allowed.includes(sub)),
    match: issues.length > 1 ? filters.match : 'any',
  };
}

export { toggle as toggleValue };

/** The week-ending dates of the picked benefit years, newest first (DI-FR-HI-04). */
export function weeksOfYears(options: HistoryOptions, years: readonly string[]): string[] {
  return options.weeks
    .filter((week) => years.includes(week.benefitYear))
    .map((week) => week.weekEnding)
    .sort((a, b) => b.localeCompare(a));
}

/**
 * A field's text: its name when empty, the pick when one, "3 selected" when more; dates and
 * years show the newest and how many more ("08/01/2026 +4") (prototype 1176–1180).
 */
export function fieldText(
  picked: readonly string[],
  labelOf: (value: string) => string,
  kind: 'dated' | 'list',
):
  | { readonly kind: 'empty' }
  | { readonly kind: 'one' | 'more'; readonly text: string; readonly count: number } {
  if (picked.length === 0) return { kind: 'empty' };
  const sorted = kind === 'dated' ? [...picked].sort((a, b) => b.localeCompare(a)) : [...picked];
  const first = sorted[0] ?? '';
  if (picked.length === 1) return { kind: 'one', text: labelOf(first), count: 1 };
  return { kind: 'more', text: labelOf(first), count: picked.length };
}

/** With a Decision filter on, the row's issues without a picked decision are dimmed (DI-FR-HI-07). */
export const isIssueDimmed = (decision: HistoryDecision, filters: HistoryFilters) =>
  filters.decisions.length > 0 && !filters.decisions.includes(decision);

/** 2026-08-01 → 08/01/2026 (a calendar date; no time zone shift). */
export function formatCalendarDate(isoDate: string): string {
  const [year = '', month = '', day = ''] = isoDate.split('-');
  return `${month}/${day}/${year}`;
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** 2026-12-31 → December 31, 2026. */
export function formatLongCalendarDate(isoDate: string): string {
  const [year = '', month = '1', day = '1'] = isoDate.split('-');
  return `${MONTHS[Number(month) - 1] ?? ''} ${String(Number(day))}, ${year}`;
}
