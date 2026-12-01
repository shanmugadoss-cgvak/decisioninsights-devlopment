import { ArrowDown, ArrowUp, ArrowUpRight, ChevronsUpDown, Pin, PinOff } from 'lucide-react';
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { AppError, QueueSort } from '@/api';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Skeleton } from '@/components/feedback/Skeleton';
import { routes } from '@/constants/routes';
import type { QueueSortKey } from '@/types/api/queue';
import type { QueueRow } from '@/types/models';
import { cn } from '@/utils/cn';
import { dueDay, formatConfidence, formatShortDate } from '@/utils/format';

/** Prototype `.adjudicator-row` (app-new.css 3845–3868): the same grid for every row. */
const rowGrid =
  'grid min-w-[790px] grid-cols-[48px_1.45fr_1.35fr_0.65fr_0.78fr_0.55fr_0.7fr_44px] items-center border-b border-line-soft px-6';

const PRIORITY_DOT = { high: 'bg-red', medium: 'bg-orange', low: 'bg-brand-500' } as const;
const STATUS_PILL = {
  new: 'border-line bg-surface-subtle text-text-soft',
  in_progress: 'border-orange-line bg-orange-bg text-[var(--pv-pill-progress-text)]',
  completed: 'border-green-line bg-green-bg text-green-strong',
} as const;

/** "High" confidence styling from 80 % (the prototype's .high rows; PRD §6.5 green ≥ 80). */
export const HIGH_CONFIDENCE = 80;

const SORT_COLUMNS: readonly {
  key: QueueSortKey;
  label: 'claimant' | 'claimId' | 'priority' | 'status' | 'due' | 'confidence';
}[] = [
  { key: 'name', label: 'claimant' },
  { key: 'claimId', label: 'claimId' },
  { key: 'priority', label: 'priority' },
  { key: 'status', label: 'status' },
  { key: 'due', label: 'due' },
  { key: 'confidence', label: 'confidence' },
];

export interface ClaimsTableProps {
  /** undefined while the first page loads. */
  readonly rows: readonly QueueRow[] | undefined;
  readonly error: AppError | null;
  readonly onRetry: () => void;
  readonly busy: boolean;
  readonly now: Date;
  readonly sort: QueueSort | null;
  readonly onSort: (key: QueueSortKey) => void;
  readonly selectedId: string | null;
  readonly onSelect: (claimId: string) => void;
  readonly onTogglePin: (row: QueueRow) => void;
  readonly pinnedTab: boolean;
  readonly panelId: string;
  readonly labelledBy: string;
}

/**
 * Claims table (DI-FR-DB-07 … 10; prototype adjudicator-dashboard.html 91–143). A semantic
 * table laid out as a grid, so explicit roles keep its meaning for screen readers. The
 * header stays in view while the rows scroll.
 */
export function ClaimsTable({
  rows,
  error,
  onRetry,
  busy,
  now,
  sort,
  onSort,
  selectedId,
  onSelect,
  onTogglePin,
  pinnedTab,
  panelId,
  labelledBy,
}: ClaimsTableProps) {
  const { t } = useTranslation();

  return (
    <div
      id={panelId}
      role="tabpanel"
      aria-labelledby={labelledBy}
      className="min-h-0 w-full min-w-0 flex-1 overflow-auto"
    >
      <table
        role="table"
        aria-label={t('dashboard.table.label')}
        aria-busy={busy || !rows}
        className="block w-full border-collapse"
      >
        <thead role="rowgroup" className="sticky top-0 z-[2] block">
          <tr
            role="row"
            className={cn(
              rowGrid,
              'min-h-[42px] bg-surface-subtle text-[10px] font-bold tracking-[0.035em] text-muted uppercase',
            )}
          >
            <th role="columnheader" className="min-w-0 text-left font-bold">
              <span className="sr-only">{t('dashboard.table.pin')}</span>
            </th>
            {SORT_COLUMNS.map((column) => {
              const active = sort?.key === column.key;
              const direction = active ? sort.direction : null;
              const Icon =
                direction === 'asc' ? ArrowUp : direction === 'desc' ? ArrowDown : ChevronsUpDown;
              return (
                <th
                  key={column.key}
                  role="columnheader"
                  aria-sort={
                    direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none'
                  }
                  className="min-w-0 text-left font-bold"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSort(column.key);
                    }}
                    className={cn(
                      'inline-flex min-h-8 cursor-pointer items-center gap-[5px] border-0 bg-transparent p-0 text-left font-bold tracking-[inherit] text-inherit uppercase hover:text-brand-700 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-3',
                      active && 'text-brand-700',
                    )}
                  >
                    {t(`dashboard.table.${column.label}`)}
                    <Icon aria-hidden="true" />
                  </button>
                </th>
              );
            })}
            <th role="columnheader" className="min-w-0 text-left font-bold">
              {t('dashboard.table.action')}
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup" className="block">
          {error && !rows ? (
            <tr role="row" className="block">
              <td role="cell" className="block">
                <ErrorState
                  error={error}
                  onRetry={onRetry}
                  className="min-h-[210px] content-center"
                />
              </td>
            </tr>
          ) : !rows ? (
            [0, 1, 2, 3, 4].map((index) => (
              <tr key={index} role="row" className={cn(rowGrid, 'min-h-[54px]')}>
                <td role="cell">
                  {index === 0 && <span className="sr-only">{t('dashboard.table.loading')}</span>}
                </td>
                <td role="cell" className="flex items-center gap-2">
                  <Skeleton className="size-7 rounded-full" />
                  <Skeleton className="h-3 w-28" />
                </td>
                <td role="cell">
                  <Skeleton className="h-3 w-36" />
                </td>
                <td role="cell">
                  <Skeleton className="h-3 w-12" />
                </td>
                <td role="cell">
                  <Skeleton className="h-5 w-20 rounded-pill" />
                </td>
                <td role="cell">
                  <Skeleton className="h-3 w-12" />
                </td>
                <td role="cell">
                  <Skeleton className="h-3 w-12" />
                </td>
                <td role="cell" />
              </tr>
            ))
          ) : rows.length === 0 ? (
            <tr role="row" className="block">
              <td
                role="cell"
                className="grid min-h-[210px] content-center justify-items-center gap-[7px] text-center text-muted"
              >
                {pinnedTab ? (
                  <>
                    <PinOff aria-hidden="true" className="size-6" />
                    <strong className="text-sm text-text">
                      {t('dashboard.empty.pinnedTitle')}
                    </strong>
                    <span className="text-[11px]">{t('dashboard.empty.pinnedBody')}</span>
                  </>
                ) : (
                  <strong className="text-sm text-text">{t('dashboard.empty.noMatch')}</strong>
                )}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <ClaimRow
                key={row.claimId}
                row={row}
                now={now}
                selected={row.claimId === selectedId}
                onSelect={onSelect}
                onTogglePin={onTogglePin}
              />
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function ClaimRow({
  row,
  now,
  selected,
  onSelect,
  onTogglePin,
}: {
  readonly row: QueueRow;
  readonly now: Date;
  readonly selected: boolean;
  readonly onSelect: (claimId: string) => void;
  readonly onTogglePin: (row: QueueRow) => void;
}) {
  const { t } = useTranslation();
  const day = dueDay(row.dueAt, now);
  const due = day === 'other' ? formatShortDate(row.dueAt) : t(`dashboard.due.${day}`);
  const high = row.confidence !== null && row.confidence >= HIGH_CONFIDENCE;

  // Clicks on the pin or ↗ don't open the drawer (DI-FR-DB-10).
  const open = (event: MouseEvent | KeyboardEvent) => {
    if ((event.target as HTMLElement).closest('a, button')) return;
    onSelect(row.claimId);
  };

  return (
    <tr
      role="row"
      tabIndex={0}
      onClick={open}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        if ((event.target as HTMLElement) !== event.currentTarget) return;
        event.preventDefault();
        open(event);
      }}
      className={cn(
        rowGrid,
        'min-h-[54px] cursor-pointer text-xs text-text-soft transition-[background] duration-[180ms] hover:bg-surface-hover focus-visible:shadow-[var(--pv-row-focus-ring)] focus-visible:outline-none',
        selected &&
          'bg-[image:var(--pv-row-selected-bg)] shadow-[inset_3px_0_0_var(--brand-500)] hover:bg-[image:var(--pv-row-selected-bg)]',
      )}
    >
      <td role="cell">
        <button
          type="button"
          aria-pressed={row.pinned}
          aria-label={t(row.pinned ? 'dashboard.table.unpinClaim' : 'dashboard.table.pinClaim', {
            name: row.claimantName,
          })}
          onClick={() => {
            onTogglePin(row);
          }}
          className={cn(
            'grid size-8 cursor-pointer place-items-center rounded-full border border-transparent bg-transparent p-0 text-red hover:border-red-line hover:bg-red-bg hover:text-red-strong focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-3.5',
            row.pinned && 'border-red-line bg-red-bg text-red-strong [&_svg]:fill-current',
          )}
        >
          <Pin aria-hidden="true" />
        </button>
      </td>
      <td role="cell" className="flex min-w-0 items-center gap-2">
        <span
          aria-hidden="true"
          className="grid size-7 flex-none place-items-center rounded-full bg-brand-50 text-[10px] font-extrabold text-navy-900 shadow-xs"
        >
          {row.initials}
        </span>
        <span className="block min-w-0">
          <strong className="block truncate text-xs text-text">{row.claimantName}</strong>
          <small className="block text-[10px] text-muted">{row.maskedSsn}</small>
        </span>
      </td>
      <td role="cell" className="min-w-0">
        {row.claimId}
      </td>
      <td role="cell" className="min-w-0">
        <i
          aria-hidden="true"
          className={cn(
            'mr-[5px] inline-block size-1.5 rounded-full align-[1px]',
            PRIORITY_DOT[row.priority],
          )}
        />
        {` ${t(`dashboard.priority.${row.priority}`)}`}
      </td>
      <td role="cell" className="min-w-0">
        <span
          className={cn(
            'inline-flex min-h-[22px] items-center gap-[7px] rounded-pill border px-2 text-[10px] font-bold tracking-[0.005em] before:size-[5px] before:rounded-full before:bg-current before:shadow-[0_0_0_3px_rgba(255,255,255,0.6)] before:content-[""]',
            STATUS_PILL[row.status],
          )}
        >
          {t(`dashboard.status.${row.status}`)}
        </span>
      </td>
      <td role="cell" className={cn('min-w-0', day === 'today' && 'font-bold text-red-strong')}>
        {due}
      </td>
      <td role="cell" className="min-w-0">
        <span
          className={cn(
            'relative inline-flex w-12 flex-col gap-1 font-bold text-accent-700 after:block after:h-[3px] after:w-full after:rounded-pill after:bg-[linear-gradient(90deg,currentColor_0_var(--confidence),var(--line-soft)_var(--confidence)_100%)] after:content-[""]',
            high && 'text-green-strong',
          )}
          style={{ '--confidence': `${String(row.confidence ?? 0)}%` } as CSSProperties}
        >
          {formatConfidence(row.confidence)}
        </span>
      </td>
      <td role="cell" className="flex justify-end">
        <Link
          to={routes.claim(row.claimId)}
          aria-label={t('dashboard.table.openClaim', { name: row.claimantName })}
          className="grid size-7 place-items-center rounded-sm border border-line bg-card text-text-soft shadow-xs transition-[background,border-color,color,transform] duration-[180ms] hover:-translate-y-px hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-[15px]"
        >
          <ArrowUpRight aria-hidden="true" />
        </Link>
      </td>
    </tr>
  );
}
