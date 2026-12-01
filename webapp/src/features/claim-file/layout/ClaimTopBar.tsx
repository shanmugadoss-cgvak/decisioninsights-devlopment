import { ArrowLeft, ArrowUpRight, CalendarClock } from 'lucide-react';
import { lazy, Suspense, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Skeleton } from '@/components/feedback/Skeleton';
import { routes } from '@/constants/routes';
import type { ClaimFile } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/format';

// The drawer's code loads the first time History is used (DI-FR-HI-01).
const HistoryDrawer = lazy(() =>
  import('../history/HistoryDrawer').then((module) => ({ default: module.HistoryDrawer })),
);

function Divider() {
  return <span aria-hidden="true" className="h-7 w-px flex-none bg-cf-slate-300" />;
}

/**
 * Claim header (DI-FR-SH-02, -03; prototype `header.claim-file-topbar`, app-new.css
 * 8363–8373, 9178, 9633–9674, 10536–10540, 10749–10757): Back, claimant name, Week Ending,
 * Filed On and History, with the notice centre on the right.
 */
export function ClaimTopBar({
  claim,
  notices,
  sidebarCollapsed,
}: {
  readonly claim: ClaimFile | undefined;
  readonly notices: ReactNode;
  readonly sidebarCollapsed: boolean;
}) {
  const { t } = useTranslation();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyUsed, setHistoryUsed] = useState(false);

  return (
    <header className="sticky top-0 z-[4] min-h-[68px] bg-cf-slate-50 p-2.5 shadow-xs backdrop-blur-[14px]">
      <div
        className={cn(
          'mx-auto grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-3 rounded-[14px] border border-cf-slate-200 bg-card px-[18px] py-2 shadow-[var(--pv-cf-shadow-topbar-card)]',
          !sidebarCollapsed && 'max-w-[1760px]',
        )}
      >
        <div className="flex min-w-0 items-center justify-between gap-3">
          <div className="flex flex-none items-center gap-4">
            <Link
              to={routes.dashboard}
              aria-label={t('claimFile.topBar.back')}
              className="grid size-9 place-items-center rounded-full border border-cf-slate-200 bg-card text-cf-slate-800 no-underline hover:border-cf-slate-300 hover:bg-cf-slate-50 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-[18px]"
            >
              <ArrowLeft aria-hidden="true" />
            </Link>
            {claim ? (
              <h1 className="m-0 text-lg leading-[1.2] font-extrabold tracking-[-0.02em] whitespace-nowrap text-text">
                {claim.claimantName}
              </h1>
            ) : (
              <Skeleton className="h-5 w-28" />
            )}
            <Divider />
            <div className="flex items-center gap-2.5">
              <MetaItem
                label={t('claimFile.topBar.weekEnding')}
                value={claim ? formatDate(claim.weekEnding) : undefined}
              />
              <Divider />
              <MetaItem
                label={t('claimFile.topBar.filedOn')}
                value={claim ? formatDate(claim.filedAt) : undefined}
              />
            </div>
            <Divider />
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={historyOpen}
              title={t('claimFile.topBar.historyTitle')}
              onClick={() => {
                setHistoryUsed(true);
                setHistoryOpen(true);
              }}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-pill border border-cf-slate-200 bg-card py-[5px] pr-2.5 pl-3 text-sm leading-[1.3] font-medium whitespace-nowrap text-cf-slate-500 shadow-[var(--pv-cf-shadow-pill)] hover:border-cf-slate-300 hover:text-cf-slate-700 focus-visible:shadow-[var(--pv-cf-history-focus)] focus-visible:outline-none [&_svg]:size-3.5',
                historyOpen &&
                  'border-cf-blue-600 font-bold text-cf-blue-800 shadow-[var(--pv-cf-shadow-tab-active)]',
              )}
            >
              <CalendarClock aria-hidden="true" />
              <span>{t('claimFile.topBar.history')}</span>
              <ArrowUpRight aria-hidden="true" className="!size-[13px] text-cf-blue-600" />
            </button>
          </div>
        </div>
        <div className="flex min-w-0 items-center justify-end gap-2.5">{notices}</div>
      </div>
      {historyUsed && (
        <Suspense fallback={null}>
          <HistoryDrawer
            open={historyOpen}
            onOpenChange={setHistoryOpen}
            claimantId={claim?.claimantId}
            claimantName={claim?.claimantName ?? ''}
          />
        </Suspense>
      )}
    </header>
  );
}

function MetaItem({
  label,
  value,
}: {
  readonly label: string;
  readonly value: string | undefined;
}) {
  return (
    <div className="grid gap-0.5">
      <span className="text-[11px] leading-none font-medium whitespace-nowrap text-cf-slate-400">
        {label}
      </span>
      {value === undefined ? (
        <Skeleton className="h-3.5 w-[76px]" />
      ) : (
        <span className="text-sm leading-[1.2] font-bold whitespace-nowrap text-cf-slate-900">
          {value}
        </span>
      )}
    </div>
  );
}
