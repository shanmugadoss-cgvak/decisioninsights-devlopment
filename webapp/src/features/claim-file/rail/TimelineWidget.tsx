import { Check, ChevronDown, ChevronUp, FolderCheck, History, Info, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/components/feedback/Skeleton';
import { HoverTip } from '@/components/ui/HoverTip';
import type { EvidenceRow, TimelineEvent } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatDate, formatTimestamp } from '@/utils/format';
import { evidenceSummary } from './railRules';
import { railLink, RailWidget } from './RailWidget';

function RailSkeleton({ rows }: { readonly rows: number }) {
  const { t } = useTranslation();
  return (
    <div aria-busy="true" className="grid gap-2.5 px-3.5 py-3">
      <span className="sr-only">{t('common.loading')}</span>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-3.5 w-full" />
      ))}
    </div>
  );
}

/**
 * Relevant Timeline (docs/03 §12; DI-FR-RL-02; prototype claim-file-process-new.html 843–882,
 * prototype-new.js 3874–3888): one line per event with its full text on hover; an info button
 * shows when and from where it was collected (hover and focus); View more shows every event in
 * full, which is also how keyboard users read a long event.
 */
export function TimelineWidget({
  events,
}: {
  readonly events: readonly TimelineEvent[] | undefined;
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  return (
    <RailWidget
      icon={History}
      title={t('claimFile.rail.timeline.title')}
      subtitle={t('claimFile.rail.timeline.subtitle')}
      name={t('claimFile.rail.timeline.name')}
      footer={
        events && events.length > 0 ? (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => {
              setExpanded((value) => !value);
            }}
            className={railLink}
          >
            <span>
              {t(
                expanded ? 'claimFile.rail.timeline.viewLess' : 'claimFile.rail.timeline.viewMore',
              )}
            </span>
            {expanded ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
          </button>
        ) : null
      }
    >
      {!events ? (
        <RailSkeleton rows={5} />
      ) : (
        <div className="pt-1.5 pr-2 pb-2 pl-[13px]">
          <ol
            aria-label={t('claimFile.rail.timeline.listLabel')}
            className={cn(
              'm-0 grid [scrollbar-width:thin] [scrollbar-color:var(--pv-cf-slate-300)_transparent] list-none p-0 pr-1',
              !expanded && 'max-h-[212px] overflow-y-auto',
            )}
          >
            {events.map((event) => {
              const when = event.to
                ? t('claimFile.rail.timeline.range', {
                    from: formatDate(event.from),
                    to: formatDate(event.to),
                  })
                : formatDate(event.from);
              const collected = t('claimFile.rail.timeline.collected', {
                at: formatTimestamp(event.collectedAt),
                source: event.source,
              });
              const text = (
                <p
                  className={cn(
                    'm-0 pl-[22px] text-xs leading-[1.4] font-semibold text-cf-slate-900',
                    expanded ? 'whitespace-normal' : 'truncate',
                  )}
                >
                  {event.text}
                </p>
              );
              return (
                <li key={event.id} className="grid gap-px py-1">
                  <div className="flex items-center gap-1.5">
                    <HoverTip text={collected} openOnFocus>
                      <button
                        type="button"
                        aria-label={collected}
                        className="inline-flex size-4 flex-none cursor-help items-center justify-center rounded-full border border-cf-slate-200 bg-cf-slate-50 p-0 text-cf-slate-400 transition-colors hover:border-cf-blue-200 hover:bg-cf-blue-50 hover:text-cf-blue-800 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-2.5"
                      >
                        <Info aria-hidden="true" />
                      </button>
                    </HoverTip>
                    <time
                      dateTime={event.from}
                      className="text-[11px] leading-none font-medium whitespace-nowrap text-cf-slate-500"
                    >
                      {when}
                    </time>
                  </div>
                  {expanded ? text : <HoverTip text={event.text}>{text}</HoverTip>}
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </RailWidget>
  );
}

/**
 * Document List / Evidence Gap (docs/03 §12; DI-FR-RL-03; prototype 884–898; app-new.css
 * 9355–9357): expected and received evidence; a gap row is red, with a ✕ and its text.
 */
export function EvidenceWidget({ rows }: { readonly rows: readonly EvidenceRow[] | undefined }) {
  const { t } = useTranslation();
  const summary = rows ? evidenceSummary(rows) : null;
  const th =
    'border-b border-cf-slate-200 bg-card px-1 pt-1 pb-1.5 text-center text-[10.5px] leading-[1.5] font-bold tracking-[0.03em] text-cf-slate-500 uppercase first:text-left';
  return (
    <RailWidget
      icon={FolderCheck}
      title={t('claimFile.rail.evidence.title')}
      name={t('claimFile.rail.evidence.name')}
      subtitle={
        summary ? (
          <>
            {t('claimFile.rail.evidence.received', summary)}
            {summary.gaps > 0 && (
              <>
                {' · '}
                <span className="font-bold text-cf-red-700">
                  {t('claimFile.rail.evidence.gaps', { count: summary.gaps })}
                </span>
              </>
            )}
          </>
        ) : (
          ' '
        )
      }
    >
      {!rows ? (
        <RailSkeleton rows={3} />
      ) : (
        <div className="px-3 pt-2 pb-3">
          {/* app-new.css: the table wrapper reaches 4 px past the body padding on each side. */}
          <div className="-mx-1 px-1">
            <table
              aria-label={t('claimFile.rail.evidence.tableLabel')}
              className="w-full border-separate border-spacing-0 text-xs leading-[1.5] text-cf-slate-700"
            >
              <thead>
                <tr>
                  {(['description', 'expected', 'received', 'relevance'] as const).map((key) => (
                    <th key={key} scope="col" className={th}>
                      {t(`claimFile.rail.evidence.col.${key}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const gap = !row.complete;
                  const cell = cn(
                    'px-1 py-[3px] text-center align-middle',
                    gap ? 'bg-cf-red-50' : 'border-b border-cf-slate-100',
                  );
                  return (
                    <tr key={row.description}>
                      <th
                        scope="row"
                        className={cn(
                          cell,
                          'text-left font-semibold',
                          gap ? 'rounded-l-lg text-cf-red-800' : 'text-cf-slate-800',
                        )}
                      >
                        {row.description}
                      </th>
                      <td className={cell}>{row.required}</td>
                      <td className={cn(cell, gap && 'font-extrabold text-cf-red-700')}>
                        {row.received}
                      </td>
                      <td className={cn(cell, gap && 'rounded-r-lg')}>
                        <span
                          className={cn(
                            'inline-grid h-[22px] place-items-center rounded-pill px-[5px] text-[10px] font-extrabold [&_svg]:size-[13px]',
                            gap
                              ? 'bg-cf-red-100 text-cf-red-700'
                              : 'bg-cf-green-100 text-cf-green-700',
                          )}
                        >
                          {gap ? <X aria-hidden="true" /> : <Check aria-hidden="true" />}
                          <span className="sr-only">
                            {t(
                              gap
                                ? 'claimFile.rail.evidence.notReceived'
                                : 'claimFile.rail.evidence.complete',
                            )}
                          </span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </RailWidget>
  );
}

export { RailSkeleton };
