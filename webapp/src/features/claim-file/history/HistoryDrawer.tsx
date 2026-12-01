import { ArrowDownUp, Files, History, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Skeleton } from '@/components/feedback/Skeleton';
import { MultiSelect } from '@/components/ui/MultiSelect';
import { Sheet, SheetClose, SheetTitle } from '@/components/ui/Sheet';
import { config } from '@/config';
import { HISTORY_SORTS } from '@/types/api/claims';
import type { HistoryFilters as Filters, HistorySort } from '@/types/models';
import { cn } from '@/utils/cn';
import { useClaimantHistory } from '../hooks/useClaim';
import { HistoryFilters, sectionCard, sectionHead } from './HistoryFilters';
import { HistoryRow } from './HistoryRow';
import {
  activeFilterCount,
  defaultFilters,
  EMPTY_FILTERS,
  formatLongCalendarDate,
} from './historyRules';

/**
 * Claimant History (docs/03 §13; DI-FR-HI-01 … 16; prototype claim-file-process-new.html
 * 1000–1011, prototype-new.js 852–1256; frame = the trace drawer, app-new.css 9299): Search &
 * Filter and Previous Claims. The filters go to the API; the first answer brings the filter
 * lists and the default view is then applied (the current benefit year, its latest five
 * weeks). The filters stay while the page is open.
 */
export function HistoryDrawer({
  open,
  onOpenChange,
  claimantId,
  claimantName,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly claimantId: string | undefined;
  readonly claimantName: string;
}) {
  const { t } = useTranslation();
  const [filters, setFilters] = useState<Filters | null>(null);
  const [settled, setSettled] = useState(false);
  const history = useClaimantHistory(claimantId, filters ?? EMPTY_FILTERS, open);

  // The first answer brings the filter lists: apply the default view (adjusting state while
  // rendering), and show results only once they match the filters on screen.
  if (filters === null && history.data && !history.isPlaceholderData) {
    setFilters(defaultFilters(history.data.options));
  }
  if (filters !== null && !settled && history.data && !history.isPlaceholderData) {
    setSettled(true);
  }

  const data = settled ? history.data : undefined;
  const sortLabel = (sort: HistorySort) => t(`claimFile.history.sort.${sort}`);
  const summary = (() => {
    if (!data || filters === null) return '';
    const years = [...filters.benefitYears]
      .sort((a, b) => b.localeCompare(a))
      .map((key) => {
        const year = data.options.benefitYears.find((item) => item.key === key);
        return t('claimFile.history.bye', { date: year ? formatLongCalendarDate(year.ends) : key });
      });
    const count = activeFilterCount(filters);
    return [
      years.length > 0 ? years.join(', ') : t('claimFile.history.allYears'),
      ...(count > 0 ? [t('claimFile.history.filtersOn', { count })] : []),
      sortLabel(filters.sort).toLowerCase(),
    ].join(' · ');
  })();

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      // Esc in an open dropdown closes the dropdown, not the drawer.
      onEscapeKeyDown={(event) => {
        if (document.querySelector('[data-listbox-open]')) event.preventDefault();
      }}
      className="w-[min(500px,100vw)] border-l-0 bg-cf-slate-50 text-text shadow-[var(--pv-an-drawer-shadow)]"
    >
      <header className="grid grid-cols-[38px_minmax(0,1fr)_auto] items-center gap-3 border-b border-cf-slate-200 bg-[image:var(--pv-an-head-bg)] px-[18px] py-4">
        <span className="grid size-[38px] place-items-center rounded-full bg-card text-cf-blue-700 shadow-[var(--pv-an-head-icon-shadow)] [&_svg]:size-[19px]">
          <History aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <SheetTitle className="m-0 text-[17px] leading-[1.2] font-extrabold tracking-[-0.025em] text-cf-slate-900">
            {t('claimFile.history.title')}
          </SheetTitle>
          <p className="m-0 mt-0.5 text-xs leading-[1.55] text-cf-slate-500">
            {t('claimFile.history.subtitle', { name: claimantName })}
          </p>
        </div>
        <SheetClose asChild>
          <button
            type="button"
            aria-label={t('claimFile.history.close')}
            className="grid size-[34px] cursor-pointer place-items-center rounded-[10px] border border-cf-slate-200 bg-card p-0 text-cf-slate-600 hover:bg-cf-slate-100 hover:text-cf-slate-900 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-[17px]"
          >
            <X aria-hidden="true" />
          </button>
        </SheetClose>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-3 pt-2.5 pb-3.5">
        {!data && history.error ? (
          <ErrorState
            error={history.error}
            onRetry={() => void history.refetch()}
            className="p-4"
          />
        ) : !data || filters === null ? (
          <div aria-busy="true" className="grid gap-2.5">
            <span className="sr-only">{t('common.loading')}</span>
            <Skeleton className="h-[197px] w-full rounded-[14px]" />
            <Skeleton className="h-[300px] w-full rounded-[14px]" />
          </div>
        ) : (
          <>
            <HistoryFilters filters={filters} options={data.options} onChange={setFilters} />
            <section
              aria-labelledby="history-results"
              aria-busy={history.isFetching}
              className={cn(
                sectionCard,
                'flex min-h-[260px] flex-1 flex-col border border-cf-slate-200 bg-card',
              )}
            >
              <h3
                id="history-results"
                className={cn(sectionHead, 'bg-[image:var(--pv-an-sec-head-bg)] py-[9px]')}
              >
                <Files aria-hidden="true" />
                {t('claimFile.history.results')}
                <MultiSelect
                  single
                  label={t('claimFile.history.field.sort')}
                  icon={ArrowDownUp}
                  text={sortLabel(filters.sort)}
                  values={[filters.sort]}
                  options={HISTORY_SORTS.map((sort) => ({ value: sort, label: sortLabel(sort) }))}
                  onToggle={(sort) => {
                    setFilters({ ...filters, sort: sort as HistorySort });
                  }}
                  className="ml-auto w-[170px] font-semibold"
                  triggerClassName="gap-[7px] px-2.5 border-cf-slate-300 bg-card text-cf-slate-700 [&_svg]:text-cf-slate-500"
                  panelClassName="left-auto min-w-[240px] font-medium"
                />
              </h3>
              <p
                role="status"
                className="m-0 flex min-h-5 items-center px-3.5 pt-2.5 pb-1 text-[11.5px] leading-[1.5] font-semibold text-cf-slate-500"
              >
                {summary}
              </p>
              {data.weeks.length === 0 ? (
                <p className="m-0 px-3.5 py-6 text-center text-sm text-cf-slate-500">
                  {t('claimFile.history.empty')}
                </p>
              ) : (
                <ul
                  aria-label={t('claimFile.history.listLabel')}
                  className="m-0 grid min-h-0 flex-1 [scrollbar-width:thin] list-none content-start overflow-y-auto px-2.5 pt-1.5 pb-2"
                >
                  {data.weeks.map((week) => (
                    <HistoryRow
                      key={week.claimId}
                      week={week}
                      options={data.options}
                      filters={filters}
                      showView={config.previousWeekView}
                    />
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </Sheet>
  );
}
