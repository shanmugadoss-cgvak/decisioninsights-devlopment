import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  FileText,
  Gavel,
  Scale,
  TriangleAlert,
  UserRound,
} from 'lucide-react';
import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { routes } from '@/constants/routes';
import type { HistoryFilters, HistoryOptions, HistoryWeek } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatCalendarDate, isIssueDimmed } from './historyRules';

const DECISION_TEXT = {
  allow: 'font-bold text-cf-green-800',
  deny: 'font-bold text-cf-red-700',
  not_applicable: '',
} as const;

/**
 * One previous week (docs/03 §13 #13, #15; DI-FR-HI-13, -14; prototype prototype-new.js
 * 1004–1027, 1236–1256; app-new.css .hw-*): the week, its issues on one line (More / Less when
 * cut off), adjudicator and final decision, discrepancy and appeal chips, ratings and View.
 */
export function HistoryRow({
  week,
  options,
  filters,
  showView,
}: {
  readonly week: HistoryWeek;
  readonly options: HistoryOptions;
  readonly filters: HistoryFilters;
  /** The read-only previous-week view is switched on (DI-FR-HI-14, Q15). */
  readonly showView: boolean;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [cutOff, setCutOff] = useState(false);
  const line = useRef<HTMLSpanElement>(null);
  const date = formatCalendarDate(week.weekEnding);
  const year = options.benefitYears.find((item) => item.key === week.benefitYear);

  // More appears only when the issues line is cut off (prototype 1236–1245).
  useLayoutEffect(() => {
    const element = line.current;
    if (!element) return undefined;
    const measure = () => {
      setCutOff(element.scrollWidth > element.clientWidth + 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);

  const shortLabel = (type: string) =>
    options.issueTypes.find((issue) => issue.type === type)?.shortLabel ?? type;
  const changed = week.finalDecision !== 'same';
  const chips = week.discrepancies.length > 0 || week.appeal;

  return (
    <li className="grid grid-cols-[34px_minmax(0,1fr)_auto] items-start gap-3 border-b border-dashed border-cf-slate-200 px-1.5 py-2.5 last:border-b-0">
      <span
        className={cn(
          'grid size-[34px] place-items-center rounded-[10px] [&_svg]:size-[17px]',
          week.eligible ? 'bg-cf-green-100 text-cf-green-700' : 'bg-cf-red-100 text-cf-red-700',
        )}
      >
        <FileText aria-hidden="true" />
        <span className="sr-only">
          {t(week.eligible ? 'claimFile.history.eligible' : 'claimFile.history.notEligible')}
        </span>
      </span>
      <div className="grid min-w-0 gap-[3px]">
        <strong className="text-[13.5px] leading-[1.3] font-bold text-cf-slate-900">
          {t('claimFile.history.week', { date })}{' '}
          <span className="text-xs leading-[1.3] font-semibold text-cf-slate-500">
            {t('claimFile.history.weekBye', {
              date: year ? formatCalendarDate(year.ends) : week.benefitYear,
            })}
          </span>
        </strong>
        <span className="flex min-w-0 items-baseline gap-1.5">
          <span
            ref={line}
            className={cn(
              'min-w-0 flex-auto text-[11.5px] leading-[1.55] text-cf-slate-500',
              open ? 'whitespace-normal' : 'truncate',
            )}
          >
            {week.issues.map((issue, index) => (
              <Fragment key={issue.type}>
                {index > 0 && (
                  <span aria-hidden="true" className="mx-0.5 text-cf-slate-300">
                    {' · '}
                  </span>
                )}
                {index > 0 && <span className="sr-only">, </span>}
                <span
                  className={cn(
                    'whitespace-nowrap',
                    isIssueDimmed(issue.decision, filters) && 'opacity-35',
                  )}
                  {...(isIssueDimmed(issue.decision, filters) ? { 'data-dimmed': '' } : {})}
                >
                  <b className="font-bold text-cf-slate-800">{shortLabel(issue.type)}</b>{' '}
                  {issue.subIssue !== null && `${issue.subIssue} `}
                  <em className={cn('not-italic', DECISION_TEXT[issue.decision])}>
                    {t(`claimFile.history.decision.${issue.decision}`)}
                  </em>
                </span>
              </Fragment>
            ))}
          </span>
          {(cutOff || open) && (
            <button
              type="button"
              aria-expanded={open}
              aria-label={t(open ? 'claimFile.history.lessLabel' : 'claimFile.history.moreLabel', {
                date,
              })}
              onClick={() => {
                setOpen((value) => !value);
              }}
              className="inline-flex flex-none cursor-pointer items-center gap-0.5 border-0 bg-transparent p-0 text-[11.5px] leading-none font-bold text-cf-blue-700 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-3"
            >
              {t(open ? 'claimFile.history.less' : 'claimFile.history.more')}
              {open ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
            </button>
          )}
        </span>
        <span className="flex flex-wrap items-center gap-1.5 text-[11.5px] leading-[1.5] text-cf-slate-500 [&_svg]:size-3 [&_svg]:flex-none [&_svg]:text-cf-slate-400">
          <span className="inline-flex items-center gap-1">
            <UserRound aria-hidden="true" />
            <span className="sr-only">{t('claimFile.history.adjudicator')}: </span>
            <b className="font-bold whitespace-nowrap text-cf-slate-700">{week.adjudicator.name}</b>
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Gavel aria-hidden="true" />
            <span className="sr-only">{t('claimFile.history.finalDecision')}: </span>
            <b
              className={cn(
                'font-bold whitespace-nowrap',
                changed ? 'text-[var(--pv-rail-sent-text)]' : 'text-cf-slate-700',
              )}
            >
              {t(`claimFile.history.final.${week.finalDecision}`)}
            </b>
          </span>
        </span>
        {chips && (
          <span className="mt-px flex flex-wrap items-center gap-1.5">
            {week.appeal && (
              <span className="inline-flex items-center gap-1 rounded-pill border border-[var(--pv-rail-sent-line)] bg-[var(--pv-rail-sent-bg)] py-px pr-2 pl-1.5 text-[10.5px] leading-[1.5] font-bold whitespace-nowrap text-[var(--pv-rail-sent-text)] [&_svg]:size-3">
                <Scale aria-hidden="true" />
                <span className="sr-only">{t('claimFile.history.appealTitle')}: </span>
                {t('claimFile.history.appeal')}
              </span>
            )}
            {week.discrepancies.map((code) => (
              <span
                key={code}
                className="inline-flex items-center gap-1 rounded-pill border border-[var(--pv-hist-disc-line)] bg-[var(--pv-hist-disc-bg)] py-px pr-2 pl-1.5 text-[10.5px] leading-[1.5] font-bold whitespace-nowrap text-[var(--pv-hist-disc-text)] [&_svg]:size-3"
              >
                <TriangleAlert aria-hidden="true" />
                {t(`claimFile.history.discrepancy.${code}`)}
              </span>
            ))}
          </span>
        )}
        <span className="flex flex-wrap items-center gap-x-3.5 gap-y-0.5">
          <Rating label={t('claimFile.history.conversation')} score={week.conversationQuality} />
          <Rating label={t('claimFile.history.documents')} score={week.documentQuality} />
        </span>
      </div>
      {showView && (
        <a
          href={routes.previousWeek(week.claimId)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('claimFile.history.viewLabel', { date })}
          className="inline-flex items-center gap-1 self-center rounded-pill border border-cf-slate-300 bg-card px-3 py-[5px] text-xs leading-[1.5] font-bold whitespace-nowrap text-cf-blue-700 no-underline hover:border-cf-blue-300 hover:bg-cf-blue-50 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-3"
        >
          {t('claimFile.history.view')}
          <ArrowUpRight aria-hidden="true" />
        </a>
      )}
    </li>
  );
}

/** "Conversation ★★★★☆" — the empty stars greyed (prototype 998–1000). */
function Rating({ label, score }: { readonly label: string; readonly score: number | null }) {
  const { t } = useTranslation();
  if (score === null) return null;
  return (
    <span className="inline-flex items-center gap-[5px]">
      <span
        aria-hidden="true"
        className="text-[11.5px] leading-[1.5] font-semibold text-cf-slate-500"
      >
        {label}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'text-xs leading-none font-bold tracking-[1px]',
          score <= 2 ? 'text-[var(--pv-hist-star-low)]' : 'text-[var(--pv-hist-star)]',
        )}
      >
        {'★'.repeat(score)}
        <span className="text-cf-slate-300">{'★'.repeat(5 - score)}</span>
      </span>
      <span className="sr-only">
        {t('claimFile.history.rating', {
          label,
          score,
          word: t(`claimFile.history.quality.${String(score) as '1' | '2' | '3' | '4' | '5'}`),
        })}
      </span>
    </span>
  );
}
