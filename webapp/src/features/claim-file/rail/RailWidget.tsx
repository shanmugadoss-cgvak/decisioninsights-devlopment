import type { LucideIcon } from 'lucide-react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';

/** A rail footer link (app-new.css 9123–9128: View more, Review Reflection Questions). */
export const railLink =
  'flex min-h-[38px] w-full cursor-pointer items-center justify-between border-0 border-t border-line-soft bg-card px-3.5 text-left text-[11px] font-bold text-brand-700 transition-colors hover:bg-brand-50 hover:text-navy-900 focus-visible:shadow-[inset_var(--focus-ring)] focus-visible:outline-none [&_svg]:size-[15px]';

/**
 * The count next to a widget title: 18 px in Reflection Questions (app-new.css 9678), 20 px
 * in Notes (9418).
 */
export function RailCount({
  children,
  title,
  tall = false,
}: {
  readonly children: ReactNode;
  readonly title?: string;
  readonly tall?: boolean;
}) {
  return (
    <span
      {...(title ? { title } : {})}
      className={cn(
        'inline-flex min-w-5 items-center justify-center rounded-pill bg-cf-blue-50 px-1.5 text-[11px] leading-none font-extrabold text-cf-blue-700',
        tall ? 'h-5' : 'h-[18px]',
      )}
    >
      {children}
    </span>
  );
}

/**
 * A right-rail widget (docs/03 §12; DI-FR-RL-01; app-new.css 9113–9118, 9447–9451): a card
 * with a round icon, title, subtitle and a chevron that collapses it to its header.
 */
export function RailWidget({
  icon: Icon,
  title,
  count,
  subtitle,
  name,
  footer,
  children,
}: {
  readonly icon: LucideIcon;
  readonly title: string;
  /** A count shown after the title. */
  readonly count?: ReactNode;
  readonly subtitle: ReactNode;
  /** Used in "Collapse <name>" / "Expand <name>". */
  readonly name: string;
  /** A link or line under the body (hidden while collapsed). */
  readonly footer?: ReactNode;
  readonly children: ReactNode;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(true);
  const headingId = useId();
  const bodyId = useId();
  const toggleLabel = t(open ? 'claimFile.rail.collapse' : 'claimFile.rail.expand', { name });
  return (
    <section
      aria-labelledby={headingId}
      className="overflow-hidden rounded-md border border-brand-200 bg-card shadow-xs"
    >
      <header
        className={cn(
          'grid grid-cols-[34px_minmax(0,1fr)_30px] items-center gap-2.5 bg-[image:var(--pv-cf-card-head-bg)] px-2.5 pt-[9px] pb-[7px]',
          open && 'border-b border-brand-100',
        )}
      >
        <span className="grid size-[34px] place-items-center rounded-full bg-card text-brand-600 shadow-xs [&_svg]:size-[18px]">
          <Icon aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3
            id={headingId}
            className="m-0 flex items-center gap-1.5 text-md leading-[1.25] font-extrabold text-text"
          >
            {title}
            {count}
          </h3>
          <p className="m-0 mt-0.5 text-[11px] leading-[1.35] text-muted">{subtitle}</p>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          aria-label={toggleLabel}
          title={toggleLabel}
          onClick={() => {
            setOpen((value) => !value);
          }}
          className="grid size-[30px] cursor-pointer place-items-center rounded-[9px] border border-cf-slate-200 bg-card p-0 text-cf-slate-600 hover:border-cf-slate-300 hover:bg-cf-slate-50 hover:text-cf-slate-900 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-4"
        >
          {open ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
        </button>
      </header>
      <div id={bodyId} hidden={!open}>
        {children}
        {footer}
      </div>
    </section>
  );
}
