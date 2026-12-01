import { CircleCheck, CircleSlash, CircleX, TriangleAlert } from 'lucide-react';
import { useRef, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import type { AppError } from '@/api';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Skeleton } from '@/components/feedback/Skeleton';
import type { Flag } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatDateTime } from '@/utils/format';
import { flagCounts, isDone, sortFlags } from './flags';
import { ResolveFlagPopover, type ResolveChoice } from './ResolveFlagPopover';
import { SummaryCardHead, summaryCardClasses } from './SummaryCard';

const ROW_TONES = {
  high: 'border-cf-red-200 bg-cf-red-50 [--c:var(--pv-cf-red-600)] [--line-c:var(--pv-cf-red-200)]',
  medium:
    'border-cf-amber-200 bg-cf-amber-50 [--c:var(--pv-cf-amber-600)] [--line-c:var(--pv-cf-amber-200)]',
  low: 'border-cf-blue-200 bg-cf-blue-50 [--c:var(--pv-cf-blue-600)] [--line-c:var(--pv-cf-blue-200)]',
  done: 'border-cf-slate-200 bg-cf-slate-50 [--line-c:var(--pv-cf-slate-200)]',
} as const;

/**
 * Attention Required (DI-FR-OV-06 … 10; prototype `.ds-attn`, prototype-new.js 1291–1461,
 * app-new.css 9469–9527, 10870–10930, 11318–11321, 11699–11708). Follows the Claim Insights
 * card's height; the list scrolls inside.
 */
export function AttentionRequiredCard({
  flags,
  error,
  onRetry,
  onResolve,
}: {
  readonly flags: readonly Flag[] | undefined;
  readonly error: AppError | null;
  readonly onRetry: () => void;
  /** Left out on a read-only page (previous week): no Resolve buttons. */
  readonly onResolve?: ((flag: Flag, choice: ResolveChoice) => void) | undefined;
}) {
  const { t } = useTranslation();
  const counts = flags ? flagCounts(flags) : null;

  return (
    <section aria-labelledby="attention-title" className={summaryCardClasses}>
      <SummaryCardHead
        id="attention-title"
        icon={TriangleAlert}
        iconClassName="text-cf-red-600"
        title={t('claimFile.attention.title')}
        subtitle={
          <Trans
            i18nKey="claimFile.attention.subtitle"
            components={[<b key="resolve" className="font-bold text-cf-blue-700" />]}
          />
        }
        aside={
          counts && (
            <span
              title={t('claimFile.attention.countTitle', counts)}
              className={cn(
                'ml-auto min-w-[22px] rounded-pill px-2 py-px text-center text-xs leading-[18px] font-extrabold',
                counts.open > 0
                  ? 'bg-cf-red-100 text-cf-red-700'
                  : 'bg-cf-green-100 text-cf-green-700',
              )}
            >
              {counts.open}
            </span>
          )
        }
      />
      {!flags && error ? (
        <ErrorState error={error} onRetry={onRetry} className="p-4" />
      ) : !flags ? (
        <ul aria-busy="true" className="m-0 flex list-none flex-col gap-1.5 px-4 pt-2.5 pb-3.5">
          <li className="sr-only">{t('common.loading')}</li>
          {[0, 1, 2, 3].map((index) => (
            <li
              key={index}
              aria-hidden="true"
              className="rounded-[10px] border border-cf-slate-200 px-3 py-3"
            >
              <Skeleton className="h-3.5 w-3/4" />
            </li>
          ))}
        </ul>
      ) : (
        <FlagList flags={flags} onResolve={onResolve} />
      )}
    </section>
  );
}

function FlagList({
  flags,
  onResolve,
}: {
  readonly flags: readonly Flag[];
  /** Left out on a read-only page (previous week): no Resolve buttons. */
  readonly onResolve?: ((flag: Flag, choice: ResolveChoice) => void) | undefined;
}) {
  const { t } = useTranslation();
  const [openFlag, setOpenFlag] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const titles = useRef(new Map<string, HTMLButtonElement>());

  if (flags.length === 0) {
    return (
      <p className="m-0 px-4 pt-2.5 pb-3.5 text-sm text-muted">{t('claimFile.attention.empty')}</p>
    );
  }

  const toggle = (id: string) => {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <ul className="m-0 flex min-h-0 flex-[1_1_0] list-none flex-col gap-1.5 overflow-y-auto px-4 pt-2.5 pb-3.5 max-[1000px]:h-auto max-[1000px]:max-h-[300px] max-[1000px]:flex-none">
      {sortFlags(flags).map((flag) => {
        const done = isDone(flag);
        const resolving = openFlag === flag.id;
        const isOpen = expanded.has(flag.id);
        const cancelled = flag.state === 'no_resolution_needed';
        const severity = t(`claimFile.attention.severity.${flag.severity}`);
        return (
          <li
            key={flag.id}
            className={cn(
              'block flex-none rounded-[10px] border p-0',
              done ? ROW_TONES.done : ROW_TONES[flag.severity],
              done && (cancelled ? '[--c:var(--pv-cf-slate-400)]' : '[--c:var(--pv-cf-green-600)]'),
            )}
          >
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-1.5 pr-2 pl-3">
              <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                <button
                  ref={(element) => {
                    if (element) titles.current.set(flag.id, element);
                  }}
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => {
                    toggle(flag.id);
                  }}
                  className={cn(
                    'cursor-pointer rounded-[5px] border-0 bg-transparent p-0 text-left text-sm leading-[1.35] font-bold text-cf-slate-900 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none',
                    done && !cancelled && 'text-cf-slate-600',
                    cancelled && 'text-cf-slate-400 line-through',
                  )}
                >
                  {flag.title}
                </button>
                <span
                  title={t('claimFile.attention.severityTitle', { level: severity })}
                  className={cn(
                    'rounded-pill border border-[var(--line-c)] bg-card px-[7px] text-[9.5px] leading-[17px] font-extrabold tracking-[0.04em] uppercase',
                    done ? 'text-cf-slate-400' : 'text-[var(--c)]',
                  )}
                >
                  {severity}
                </span>
              </span>
              {done ? (
                <button
                  type="button"
                  disabled
                  aria-label={t(
                    cancelled
                      ? 'claimFile.attention.noActionLabel'
                      : 'claimFile.attention.resolvedLabel',
                    { title: flag.title },
                  )}
                  title={t(
                    cancelled ? 'claimFile.attention.noneHeading' : 'claimFile.attention.resolved',
                  )}
                  className={cn(
                    'inline-flex h-[25px] cursor-not-allowed items-center gap-[5px] rounded-pill border border-transparent bg-transparent pr-2.5 pl-2 text-[11px] leading-none font-semibold whitespace-nowrap',
                    cancelled
                      ? 'text-cf-slate-500 [&_svg]:size-[13px]'
                      : 'text-cf-green-700 opacity-65 [&_svg]:size-[15px]',
                  )}
                >
                  {cancelled ? (
                    <CircleSlash aria-hidden="true" />
                  ) : (
                    <CircleCheck aria-hidden="true" />
                  )}
                  <span>
                    {t(cancelled ? 'claimFile.attention.noAction' : 'claimFile.attention.resolved')}
                  </span>
                </button>
              ) : onResolve ? (
                <ResolveFlagPopover
                  flag={flag}
                  open={resolving}
                  onOpen={() => {
                    setOpenFlag(flag.id);
                  }}
                  onClose={() => {
                    setOpenFlag(null);
                  }}
                  onResolve={(choice) => {
                    setOpenFlag(null);
                    onResolve(flag, choice);
                    // The Resolve button is disabled once done: return focus to the title.
                    window.setTimeout(() => titles.current.get(flag.id)?.focus(), 0);
                  }}
                >
                  <button
                    type="button"
                    // The name starts with the visible text (WCAG 2.5.3); the prototype said "Mark as resolved".
                    aria-label={t(
                      resolving
                        ? 'claimFile.attention.resolvingLabel'
                        : 'claimFile.attention.resolveLabel',
                      { title: flag.title },
                    )}
                    title={t('claimFile.attention.resolveTitle')}
                    className={cn(
                      'inline-flex h-[25px] cursor-pointer items-center gap-[5px] rounded-pill border border-cf-blue-200 bg-card pr-2.5 pl-2 text-[11px] leading-none font-semibold whitespace-nowrap text-cf-blue-700 hover:border-cf-blue-400 hover:bg-cf-blue-50 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-[13px]',
                      resolving && 'border-dashed border-cf-blue-400 bg-cf-blue-50',
                    )}
                  >
                    <CircleCheck aria-hidden="true" />
                    <span>
                      {t(
                        resolving ? 'claimFile.attention.resolving' : 'claimFile.attention.resolve',
                      )}
                    </span>
                  </button>
                </ResolveFlagPopover>
              ) : null}
            </div>
            {isOpen && (
              <div className="pr-3 pb-2 pl-[70px] text-[12.5px] leading-[1.5] text-cf-slate-600">
                <p className="m-0">{flag.text}</p>
                {flag.resolution && (
                  <div
                    className={cn(
                      'mt-2 grid gap-[3px] rounded-r-xs border-l-[3px] px-2.5 py-[7px]',
                      cancelled
                        ? 'border-cf-slate-400 bg-cf-slate-100'
                        : 'border-cf-green-600 bg-cf-green-50',
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <strong
                        className={cn(
                          'inline-flex items-center gap-1 text-[11px] font-bold tracking-[0.03em] uppercase [&_svg]:size-3',
                          cancelled ? 'text-cf-slate-600' : 'text-cf-green-700',
                        )}
                      >
                        {cancelled ? (
                          <CircleX aria-hidden="true" />
                        ) : (
                          <CircleCheck aria-hidden="true" />
                        )}
                        {t(
                          cancelled
                            ? 'claimFile.attention.noneHeading'
                            : 'claimFile.attention.noteHeading',
                        )}
                      </strong>
                      <time
                        dateTime={flag.resolution.at}
                        className="ml-auto text-[11px] font-semibold text-cf-slate-500"
                      >
                        {formatDateTime(flag.resolution.at)}
                      </time>
                      <span
                        role="img"
                        aria-label={t(
                          cancelled
                            ? 'claimFile.attention.markedBy'
                            : 'claimFile.attention.resolvedBy',
                          { name: flag.resolution.byName },
                        )}
                        title={t(
                          cancelled
                            ? 'claimFile.attention.markedBy'
                            : 'claimFile.attention.resolvedBy',
                          { name: flag.resolution.byName },
                        )}
                        className="grid size-4 place-items-center rounded-full bg-[var(--pv-cf-avatar-dark)] text-[7.5px] font-extrabold text-text-inverse"
                      >
                        {flag.resolution.byInitials}
                      </span>
                    </div>
                    <p
                      className={cn(
                        'm-0',
                        cancelled || !flag.resolution.note
                          ? 'text-cf-slate-500 italic'
                          : 'text-cf-green-900',
                      )}
                    >
                      {cancelled
                        ? t('claimFile.attention.markedNone')
                        : (flag.resolution.note ?? t('claimFile.attention.resolvedNoNote'))}
                    </p>
                  </div>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
