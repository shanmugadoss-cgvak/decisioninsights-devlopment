import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface PaginationProps {
  readonly label: string;
  readonly page: number;
  readonly pageCount: number;
  readonly onPage: (page: number) => void;
  readonly previousLabel: string;
  readonly nextLabel: string;
  readonly pageLabel: (page: number) => string;
}

/** Prototype `.queue-pagination` (app-new.css 4220–4254; prototype-new.js 522, 619–626). */
const pageButton =
  'grid size-7 cursor-pointer place-items-center rounded-xs border border-line bg-card p-0 text-[10px] font-bold text-text-soft enabled:hover:border-brand-500 enabled:hover:bg-brand-50 enabled:hover:text-brand-700 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none disabled:cursor-default disabled:opacity-[0.42] [&_svg]:size-[13px]';

/** Previous, page numbers and Next; disabled at the ends (DI-FR-DB-12). */
export function Pagination({
  label,
  page,
  pageCount,
  onPage,
  previousLabel,
  nextLabel,
  pageLabel,
}: PaginationProps) {
  const pages = Array.from({ length: Math.max(1, pageCount) }, (_, index) => index + 1);
  return (
    <nav aria-label={label} className="flex items-center gap-1">
      <button
        type="button"
        aria-label={previousLabel}
        disabled={page <= 1}
        onClick={() => {
          onPage(page - 1);
        }}
        className={pageButton}
      >
        <ChevronLeft aria-hidden="true" />
      </button>
      {pages.map((number) => (
        <button
          key={number}
          type="button"
          aria-label={pageLabel(number)}
          aria-current={number === page ? 'page' : undefined}
          onClick={() => {
            onPage(number);
          }}
          className={cn(
            pageButton,
            number === page && 'border-brand-500 bg-brand-50 text-brand-700',
          )}
        >
          {number}
        </button>
      ))}
      <button
        type="button"
        aria-label={nextLabel}
        disabled={page >= pageCount}
        onClick={() => {
          onPage(page + 1);
        }}
        className={pageButton}
      >
        <ChevronRight aria-hidden="true" />
      </button>
    </nav>
  );
}
