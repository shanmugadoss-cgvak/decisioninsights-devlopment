import { describe, expect, it } from 'vitest';
import { toClaimantHistory } from '@/api/mappers/claims';
import { claimantHistory } from '@/mocks/fixtures/placeholder/history';
import {
  activeFilterCount,
  defaultFilters,
  EMPTY_FILTERS,
  fieldText,
  formatCalendarDate,
  formatLongCalendarDate,
  isDefaultView,
  isIssueDimmed,
  toggleBenefitYear,
  toggleIssueType,
  weeksOfYears,
} from './historyRules';

const options = toClaimantHistory(claimantHistory(EMPTY_FILTERS)).options;

describe('Claimant History default view (DI-FR-HI-02 … 04)', () => {
  it('picks the current benefit year and its latest five weeks', () => {
    expect(defaultFilters(options)).toEqual({
      ...EMPTY_FILTERS,
      benefitYears: ['2026'],
      weeks: ['2026-08-01', '2026-07-25', '2026-07-18', '2026-07-11', '2026-07-04'],
    });
    expect(defaultFilters(options, 'oldest').sort).toBe('oldest');
  });

  it('greys out Reset at the default, whatever the sort', () => {
    const defaults = defaultFilters(options);
    expect(isDefaultView(defaults, options)).toBe(true);
    expect(isDefaultView({ ...defaults, sort: 'conversation_low' }, options)).toBe(true);
    expect(isDefaultView({ ...defaults, decisions: ['deny'] }, options)).toBe(false);
    expect(isDefaultView({ ...defaults, weeks: ['2026-08-01'] }, options)).toBe(false);
  });

  it('counts the filters besides the dates', () => {
    expect(activeFilterCount(EMPTY_FILTERS)).toBe(0);
    expect(
      activeFilterCount({ ...EMPTY_FILTERS, issues: ['ABLE'], adjudicators: ['adj-sj'] }),
    ).toBe(2);
  });
});

describe('picks that follow the years and issue types (DI-FR-HI-03, -05, -06)', () => {
  it('drops the weeks of a removed benefit year', () => {
    const picked = {
      ...defaultFilters(options),
      benefitYears: ['2026', '2024'],
      weeks: ['2026-08-01', '2024-08-24'],
    };
    expect(toggleBenefitYear(picked, '2026', options)).toMatchObject({
      benefitYears: ['2024'],
      weeks: ['2024-08-24'],
    });
    expect(weeksOfYears(options, ['2024'])).toEqual(['2024-12-21', '2024-08-24', '2024-01-20']);
  });

  it('drops the sub-issues of a removed issue type, and Match with fewer than two', () => {
    const picked = {
      ...EMPTY_FILTERS,
      issues: ['ABLE', 'AVAILABLE'],
      match: 'all' as const,
      subIssues: ['Pregnancy', 'Childcare'],
    };
    expect(toggleIssueType(picked, 'ABLE', options)).toMatchObject({
      issues: ['AVAILABLE'],
      subIssues: ['Childcare'],
      match: 'any',
    });
    expect(toggleIssueType(picked, 'REFUSAL', options).match).toBe('all');
  });
});

describe('field texts, dates and dimming (DI-FR-HI-04, -07)', () => {
  it('shows the name, the pick, "+4" for dates and a count for lists', () => {
    expect(fieldText([], String, 'list')).toEqual({ kind: 'empty' });
    expect(fieldText(['Deny'], String, 'list')).toEqual({ kind: 'one', text: 'Deny', count: 1 });
    expect(fieldText(['2026-07-04', '2026-08-01'], formatCalendarDate, 'dated')).toEqual({
      kind: 'more',
      text: '08/01/2026',
      count: 2,
    });
  });

  it('formats calendar dates without a time zone shift', () => {
    expect(formatCalendarDate('2026-08-01')).toBe('08/01/2026');
    expect(formatLongCalendarDate('2026-12-31')).toBe('December 31, 2026');
    expect(formatLongCalendarDate('2024-01-05')).toBe('January 5, 2024');
  });

  it('dims the issues without a picked decision', () => {
    const deny = { ...EMPTY_FILTERS, decisions: ['deny' as const] };
    expect(isIssueDimmed('deny', deny)).toBe(false);
    expect(isIssueDimmed('not_applicable', deny)).toBe(true);
    expect(isIssueDimmed('not_applicable', EMPTY_FILTERS)).toBe(false);
  });
});
