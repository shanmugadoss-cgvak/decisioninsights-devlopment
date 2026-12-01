import { useQueryClient } from '@tanstack/react-query';
import { Gavel, Inbox } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { isAppError, QUEUE_PAGE_SIZE, type QueueQuery } from '@/api';
import { useAuth } from '@/app/auth/AuthContext';
import { Toast, type ToastMessage } from '@/components/feedback/Toast';
import { AppShell } from '@/components/layout/AppShell';
import { WorkspaceTopBar } from '@/components/layout/WorkspaceTopBar';
import { buttonClasses } from '@/components/ui/Button';
import { Pagination } from '@/components/ui/Pagination';
import { routes } from '@/constants/routes';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { QueueSortKey, QueueTab } from '@/types/api/queue';
import { cn } from '@/utils/cn';
import { ClaimDrawer } from '../components/ClaimDrawer';
import { ClaimSearchBar, type SearchTexts } from '../components/ClaimSearchBar';
import { ClaimsTable } from '../components/ClaimsTable';
import { StatusTabs } from '../components/StatusTabs';
import { SummaryCards } from '../components/SummaryCards';
import { defaultPanelFilters, filedRangeDays, useDashboardView } from '../dashboardView';
import { findNextClaimId, usePinClaim, useQueueList, useQueueSummary } from '../hooks/useQueue';

/** Search text applies 300 ms after typing stops (DI-FR-DB-03). */
export const SEARCH_DEBOUNCE_MS = 300;
const NO_TEXT: SearchTexts = { claimId: '', claimant: '', general: '' };
const PANEL_ID = 'dashboard-claims';

/**
 * Adjudicator Dashboard — DEV page (docs/03 §4; prototype adjudicator-dashboard.html;
 * DI-FR-DB-01 … 14). Tab, filters, sort and page live in the URL; the search boxes in
 * memory only (no names in URLs).
 */
export function DashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [view, setView] = useDashboardView();
  const [mountedAt] = useState(() => new Date());
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const showToast = (text: string, tone: ToastMessage['tone']) => {
    setToast((previous) => ({ text, tone, id: (previous?.id ?? 0) + 1 }));
  };

  useEffect(() => {
    document.title = t('dashboard.pageTitle');
  }, [t]);

  // Search boxes: typed text, applied after the debounce or at once with Search.
  const [texts, setTexts] = useState<SearchTexts>(NO_TEXT);
  const debouncedTexts = useDebouncedValue(texts, SEARCH_DEBOUNCE_MS);
  const [searchedTexts, setSearchedTexts] = useState<SearchTexts | null>(null);
  const appliedTexts = searchedTexts ?? debouncedTexts;

  // Filters panel: edited here, applied with Search; follows the URL (Back, Clear all).
  const [filtersOpen, setFiltersOpen] = useState(false);
  const appliedFiltersKey = JSON.stringify(view.filters);
  const [panelBase, setPanelBase] = useState(appliedFiltersKey);
  const [panel, setPanel] = useState(view.filters);
  if (panelBase !== appliedFiltersKey) {
    setPanelBase(appliedFiltersKey);
    setPanel(view.filters);
  }

  const query: QueueQuery = {
    tab: view.tab,
    claimId: appliedTexts.claimId,
    claimant: appliedTexts.claimant,
    q: appliedTexts.general,
    ...(view.filters.priority === '' ? {} : { priority: view.filters.priority }),
    dueFrom: view.filters.dueFrom,
    dueTo: view.filters.dueTo,
    filedFrom: view.filters.filedFrom,
    filedTo: view.filters.filedTo,
    ...(view.sort ? { sort: view.sort } : {}),
    page: view.page,
    pageSize: QUEUE_PAGE_SIZE,
  };
  const summary = useQueueSummary();
  const list = useQueueList(query);
  const rows = list.data?.rows;
  const now = list.dataUpdatedAt > 0 ? new Date(list.dataUpdatedAt) : mountedAt;

  // The drawer shows a row of the current page and closes when that row leaves it.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedRow = rows?.find((row) => row.claimId === selectedId) ?? null;
  if (selectedId !== null && rows && !list.isPlaceholderData && !selectedRow) {
    setSelectedId(null);
  }

  const pin = usePinClaim({
    onFailed: () => {
      showToast(t('dashboard.pinFailed'), 'error');
    },
  });

  const [openingNext, setOpeningNext] = useState(false);
  async function openNextClaim() {
    setOpeningNext(true);
    try {
      // Through the query cache, so an expired session signs out like any other read.
      const claimId = await queryClient.query({
        queryKey: ['queue', 'next'],
        queryFn: findNextClaimId,
        staleTime: 0,
      });
      if (claimId) await navigate(routes.claim(claimId));
      else showToast(t('dashboard.queue.noClaimToOpen'), 'success');
    } catch (error) {
      showToast(t(isAppError(error) ? error.messageKey : 'errors.unknown'), 'error');
    } finally {
      setOpeningNext(false);
    }
  }

  const changeTexts = (next: SearchTexts) => {
    setTexts(next);
    setSearchedTexts(null);
    if (view.page !== 1) setView({ page: 1 }, { replace: true });
  };
  const search = () => {
    setSearchedTexts(texts);
    setView({ filters: panel, page: 1 });
  };
  const clearAll = () => {
    setTexts(NO_TEXT);
    setSearchedTexts(NO_TEXT);
    setView({ filters: defaultPanelFilters(), page: 1 });
  };
  const selectTab = (tab: QueueTab) => {
    setView({ tab, page: 1 });
  };
  const sortBy = (key: QueueSortKey) => {
    const direction = view.sort?.key === key && view.sort.direction === 'asc' ? 'desc' : 'asc';
    setView({ sort: { key, direction }, page: 1 });
  };

  const total = list.data?.total ?? 0;
  const page = list.data?.page ?? view.page;
  const pageSize = list.data?.pageSize ?? QUEUE_PAGE_SIZE;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const name = user?.name ?? '';

  return (
    <AppShell fitViewport>
      {({ sidebarCollapsed }) => (
        <>
          <WorkspaceTopBar
            title={t('dashboard.title')}
            subtitle={
              <>
                {name} <span aria-hidden="true">·</span> {t('shell.role')}
              </>
            }
            aside={
              summary.data && (
                <p className="m-0 mt-[5px] flex items-center gap-[7px] rounded-sm bg-brand-50 px-2.5 py-[7px] text-md leading-body text-text-soft">
                  <Inbox aria-hidden="true" className="size-4 text-brand-600" />
                  <span>
                    <Trans
                      i18nKey="dashboard.awaiting"
                      count={summary.data.assigned}
                      components={[<strong key="count" className="text-navy-900" />]}
                    />
                  </span>
                </p>
              )
            }
          />
          <main
            className={cn(
              'flex min-h-0 w-full flex-1 flex-col overflow-hidden px-10 py-5 max-[1250px]:px-7 max-[1100px]:px-6',
              !sidebarCollapsed && 'max-w-[1520px]',
            )}
          >
            <SummaryCards
              summary={summary.data}
              error={summary.error}
              onRetry={() => void summary.refetch()}
            />
            <section
              aria-labelledby="queue-title"
              className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-line-soft bg-card shadow-[var(--shadow-sm),var(--inset-highlight)]"
            >
              <header className="flex min-h-[52px] items-center justify-between gap-4 border-b border-line-soft bg-card px-[18px] py-2.5">
                <h2
                  id="queue-title"
                  className="text-base m-0 leading-tight font-bold tracking-[-0.02em] text-navy-900"
                >
                  {t('dashboard.queue.title')}
                </h2>
                <button
                  type="button"
                  aria-busy={openingNext || undefined}
                  disabled={openingNext}
                  onClick={() => void openNextClaim()}
                  className={cn(
                    buttonClasses.base,
                    buttonClasses.primary,
                    'min-h-9 gap-1.5 px-3.5 text-[12.5px] [&_svg]:size-[15px]',
                  )}
                >
                  <Gavel aria-hidden="true" />
                  {t('dashboard.queue.claimAdjudication')}
                </button>
              </header>
              <ClaimSearchBar
                texts={texts}
                onTextsChange={changeTexts}
                filters={panel}
                onFiltersChange={setPanel}
                filtersOpen={filtersOpen}
                onToggleFilters={() => {
                  setFiltersOpen((open) => !open);
                }}
                onSearch={search}
                onClearAll={clearAll}
              />
              <StatusTabs
                selected={view.tab}
                onSelect={selectTab}
                counts={list.data?.counts}
                rangeDays={filedRangeDays(view.filters)}
                panelId={PANEL_ID}
              />
              <ClaimsTable
                rows={rows}
                error={list.error}
                onRetry={() => void list.refetch()}
                busy={list.isPlaceholderData}
                now={now}
                sort={view.sort}
                onSort={sortBy}
                selectedId={selectedRow?.claimId ?? null}
                onSelect={setSelectedId}
                onTogglePin={(row) => {
                  pin.mutate({ claimId: row.claimId, pinned: !row.pinned });
                }}
                pinnedTab={view.tab === 'pinned'}
                panelId={PANEL_ID}
                labelledBy={`${PANEL_ID}-tab-${view.tab}`}
              />
              <footer className="flex min-h-[46px] flex-none items-center justify-between bg-surface-subtle px-4 text-[10px] text-muted">
                <span aria-live="polite">
                  {total > 0
                    ? t('dashboard.footer.showing', {
                        start: (page - 1) * pageSize + 1,
                        end: Math.min(page * pageSize, total),
                        total,
                      })
                    : list.data
                      ? t('dashboard.footer.none')
                      : ''}
                </span>
                <Pagination
                  label={t('dashboard.footer.pages')}
                  page={page}
                  pageCount={pageCount}
                  onPage={(next) => {
                    setView({ page: next });
                  }}
                  previousLabel={t('dashboard.footer.previous')}
                  nextLabel={t('dashboard.footer.next')}
                  pageLabel={(number) => t('dashboard.footer.page', { page: number })}
                />
              </footer>
            </section>
          </main>
          <ClaimDrawer
            row={selectedRow}
            now={now}
            onClose={() => {
              setSelectedId(null);
            }}
          />
          <Toast message={toast} />
        </>
      )}
    </AppShell>
  );
}
