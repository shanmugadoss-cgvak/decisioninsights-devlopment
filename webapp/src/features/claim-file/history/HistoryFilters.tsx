import type { LucideIcon } from 'lucide-react';
import {
  CalendarDays,
  CalendarRange,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  GitCompareArrows,
  RotateCcw,
  SlidersHorizontal,
  Tag,
  Tags,
  TriangleAlert,
  UserRound,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { MultiSelect, type MultiSelectOption } from '@/components/ui/MultiSelect';
import {
  HISTORY_DECISIONS,
  HISTORY_DISCREPANCIES,
  HISTORY_FINAL_DECISIONS,
} from '@/types/api/claims';
import type { HistoryFilters as Filters, HistoryOptions } from '@/types/models';
import { cn } from '@/utils/cn';
import {
  defaultFilters,
  fieldText,
  formatCalendarDate,
  formatLongCalendarDate,
  isDefaultView,
  toggleBenefitYear,
  toggleIssueType,
  toggleValue,
  weeksOfYears,
} from './historyRules';

export const sectionCard = 'rounded-[14px] shadow-[var(--pv-an-sec-shadow)]';
export const sectionHead =
  'm-0 flex items-center gap-2 rounded-t-[14px] border-b border-[var(--pv-an-sec-head-line)] pr-3 pl-3.5 text-[13px] leading-[1.2] font-extrabold text-cf-slate-800 [&>svg]:size-[15px] [&>svg]:flex-none [&>svg]:text-cf-blue-600';

/**
 * Search & Filter (docs/03 §13 #2–#11; DI-FR-HI-02 … 10; prototype prototype-new.js
 * 1031–1045, 1104–1256; app-new.css .hc-*): eight checklists in two columns, Reset filters
 * and a chevron that collapses the card.
 */
export function HistoryFilters({
  filters,
  options,
  onChange,
}: {
  readonly filters: Filters;
  readonly options: HistoryOptions;
  readonly onChange: (filters: Filters) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(true);
  const atDefault = isDefaultView(filters, options);
  const toggleLabel = t(open ? 'claimFile.rail.collapse' : 'claimFile.rail.expand', {
    name: t('claimFile.history.search'),
  });

  const byeLabel = (key: string) => {
    const year = options.benefitYears.find((item) => item.key === key);
    return t('claimFile.history.bye', {
      date: year ? formatLongCalendarDate(year.ends) : key,
    });
  };
  const issueLabel = (type: string) =>
    options.issueTypes.find((issue) => issue.type === type)?.shortLabel ?? type;
  const adjudicatorName = (id: string) =>
    options.adjudicators.find((item) => item.id === id)?.name ?? id;

  const text = (
    field: keyof typeof FIELD_ICON,
    picked: readonly string[],
    labelOf: (value: string) => string,
    kind: 'dated' | 'list' = 'list',
  ) => {
    const value = fieldText(picked, labelOf, kind);
    if (value.kind === 'empty') return t(`claimFile.history.field.${field}`);
    if (value.kind === 'one') return value.text;
    return kind === 'dated'
      ? t('claimFile.history.plusMore', { text: value.text, count: value.count - 1 })
      : t('claimFile.history.selected', { count: value.count });
  };

  const field = (
    name: keyof typeof FIELD_ICON,
    props: {
      readonly picked: readonly string[];
      readonly options: readonly MultiSelectOption[];
      readonly onToggle: (value: string) => void;
      readonly text: string;
      readonly empty?: string;
      readonly footer?: ReactNode;
      readonly panelClassName?: string;
    },
  ) => (
    <MultiSelect
      label={t(`claimFile.history.field.${name}`)}
      icon={FIELD_ICON[name]}
      text={props.text}
      values={props.picked}
      options={props.options}
      onToggle={props.onToggle}
      {...(props.empty ? { empty: props.empty } : {})}
      {...(props.footer ? { footer: props.footer } : {})}
      {...(props.panelClassName ? { panelClassName: props.panelClassName } : {})}
    />
  );

  const yearsPicked = filters.benefitYears;
  const weekOptions = weeksOfYears(options, yearsPicked).map((week) => ({
    value: week,
    label: formatCalendarDate(week),
  }));
  const subIssueTypes = options.issueTypes.filter((issue) => filters.issues.includes(issue.type));

  return (
    <section
      aria-labelledby="history-search"
      className={cn(sectionCard, 'border border-cf-blue-200 bg-[image:var(--pv-hist-search-bg)]')}
    >
      <h3
        id="history-search"
        className={cn(
          sectionHead,
          'bg-[image:var(--pv-hist-search-head-bg)] py-1.5',
          !open && 'rounded-b-[14px] border-b-0',
        )}
      >
        <SlidersHorizontal aria-hidden="true" />
        {t('claimFile.history.search')}
        <button
          type="button"
          disabled={atDefault}
          onClick={() => {
            onChange(defaultFilters(options, filters.sort));
          }}
          className="ml-auto inline-flex h-[26px] cursor-pointer items-center gap-1.5 rounded-pill border border-cf-blue-200 bg-card px-3 text-xs leading-[1.175] font-bold text-cf-blue-700 hover:bg-cf-blue-50 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none disabled:cursor-not-allowed disabled:border-cf-slate-200 disabled:bg-cf-slate-50 disabled:text-cf-slate-400 [&_svg]:size-3.5"
        >
          <RotateCcw aria-hidden="true" />
          {t('claimFile.history.reset')}
        </button>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="history-search-body"
          aria-label={toggleLabel}
          title={toggleLabel}
          onClick={() => {
            setOpen((value) => !value);
          }}
          className="ml-2 grid size-[26px] cursor-pointer place-items-center rounded-[9px] border border-cf-slate-200 bg-card p-0 text-cf-slate-600 hover:border-cf-slate-300 hover:bg-cf-slate-50 hover:text-cf-slate-900 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-4"
        >
          {open ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
        </button>
      </h3>
      <div id="history-search-body" hidden={!open} className="px-3 pt-2 pb-2.5">
        <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
          {field('years', {
            picked: yearsPicked,
            text: text('years', yearsPicked, byeLabel, 'dated'),
            options: options.benefitYears.map((year) => ({
              value: year.key,
              label: t(year.current ? 'claimFile.history.byeCurrent' : 'claimFile.history.bye', {
                date: formatLongCalendarDate(year.ends),
              }),
            })),
            onToggle: (key) => {
              onChange(toggleBenefitYear(filters, key, options));
            },
            panelClassName: 'min-w-[270px]',
          })}
          {field('weeks', {
            picked: filters.weeks,
            text: text('weeks', filters.weeks, formatCalendarDate, 'dated'),
            options: weekOptions,
            empty: t(
              yearsPicked.length === 0
                ? 'claimFile.history.weeksEmpty'
                : 'claimFile.history.noWeeks',
            ),
            onToggle: (week) => {
              onChange({ ...filters, weeks: toggleValue(filters.weeks, week) });
            },
            footer:
              filters.weeks.length > 0 ? (
                <div className="mt-1 flex items-center justify-end border-t border-[var(--pv-an-sec-head-line)] px-1.5 pt-1.5 pb-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      onChange({ ...filters, weeks: [] });
                    }}
                    className="cursor-pointer rounded-[5px] border-0 bg-transparent px-1.5 py-0.5 text-[11px] font-bold text-cf-blue-600 hover:bg-cf-blue-50 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none"
                  >
                    {t('claimFile.history.clear')}
                  </button>
                </div>
              ) : undefined,
            panelClassName: 'left-auto w-[280px] max-h-[340px] p-1',
          })}
          {field('issues', {
            picked: filters.issues,
            text: text('issues', filters.issues, issueLabel),
            options: options.issueTypes.map((issue) => ({
              value: issue.type,
              label: issue.shortLabel,
            })),
            onToggle: (type) => {
              onChange(toggleIssueType(filters, type, options));
            },
            footer:
              filters.issues.length > 1 ? (
                <div className="mt-1 flex items-center justify-between gap-2 border-t border-dashed border-cf-slate-200 px-2 pt-[7px] pb-[3px] text-[11px] font-bold text-cf-slate-500">
                  <span id="history-match">{t('claimFile.history.match')}</span>
                  <span
                    role="group"
                    aria-label={t('claimFile.history.matchLabel')}
                    className="inline-flex rounded-pill border border-cf-slate-200 bg-card p-0.5"
                  >
                    {(['any', 'all'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={filters.match === mode}
                        onClick={() => {
                          onChange({ ...filters, match: mode });
                        }}
                        className={cn(
                          'cursor-pointer rounded-pill border-0 px-2.5 py-px text-[11px] leading-[1.5] font-bold focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none',
                          filters.match === mode
                            ? 'bg-cf-blue-600 text-text-inverse'
                            : 'bg-transparent text-cf-slate-500',
                        )}
                      >
                        {t(`claimFile.history.${mode}`)}
                      </button>
                    ))}
                  </span>
                </div>
              ) : undefined,
          })}
          {field('subIssues', {
            picked: filters.subIssues,
            text: text('subIssues', filters.subIssues, (value) => value),
            options: subIssueTypes.flatMap((issue) =>
              issue.subIssues.map((sub) => ({
                value: sub,
                label: sub,
                ...(subIssueTypes.length > 1 ? { group: issue.shortLabel } : {}),
              })),
            ),
            empty: t('claimFile.history.subIssuesEmpty'),
            onToggle: (sub) => {
              onChange({ ...filters, subIssues: toggleValue(filters.subIssues, sub) });
            },
          })}
          {field('decisions', {
            picked: filters.decisions,
            text: text('decisions', filters.decisions, (value) =>
              t(`claimFile.history.decision.${value as Filters['decisions'][number]}`),
            ),
            options: HISTORY_DECISIONS.map((decision) => ({
              value: decision,
              label: t(`claimFile.history.decision.${decision}`),
            })),
            onToggle: (decision) => {
              onChange({
                ...filters,
                decisions: toggleValue(filters.decisions, decision as Filters['decisions'][number]),
              });
            },
          })}
          {field('discrepancies', {
            picked: filters.discrepancies,
            text: text('discrepancies', filters.discrepancies, (value) =>
              t(`claimFile.history.discrepancy.${value as Filters['discrepancies'][number]}`),
            ),
            options: [...HISTORY_DISCREPANCIES, 'none' as const].map((code) => ({
              value: code,
              label: t(`claimFile.history.discrepancy.${code}`),
            })),
            onToggle: (code) => {
              onChange({
                ...filters,
                discrepancies: toggleValue(
                  filters.discrepancies,
                  code as Filters['discrepancies'][number],
                ),
              });
            },
            panelClassName: 'min-w-[230px]',
          })}
          {field('finalDecisions', {
            picked: filters.finalDecisions,
            text: text('finalDecisions', filters.finalDecisions, (value) =>
              t(`claimFile.history.final.${value as Filters['finalDecisions'][number]}`),
            ),
            options: HISTORY_FINAL_DECISIONS.map((final) => ({
              value: final,
              label: t(`claimFile.history.final.${final}`),
            })),
            onToggle: (final) => {
              onChange({
                ...filters,
                finalDecisions: toggleValue(
                  filters.finalDecisions,
                  final as Filters['finalDecisions'][number],
                ),
              });
            },
          })}
          {field('adjudicators', {
            picked: filters.adjudicators,
            text: text('adjudicators', filters.adjudicators, adjudicatorName),
            options: options.adjudicators.map((adjudicator) => ({
              value: adjudicator.id,
              label: adjudicator.isCurrent
                ? t('claimFile.history.you', { name: adjudicator.name })
                : adjudicator.name,
            })),
            onToggle: (id) => {
              onChange({ ...filters, adjudicators: toggleValue(filters.adjudicators, id) });
            },
          })}
        </div>
      </div>
    </section>
  );
}

const FIELD_ICON: Record<
  | 'years'
  | 'weeks'
  | 'issues'
  | 'subIssues'
  | 'decisions'
  | 'discrepancies'
  | 'finalDecisions'
  | 'adjudicators',
  LucideIcon
> = {
  years: CalendarRange,
  weeks: CalendarDays,
  issues: Tag,
  subIssues: Tags,
  decisions: CircleCheck,
  discrepancies: TriangleAlert,
  finalDecisions: GitCompareArrows,
  adjudicators: UserRound,
};
