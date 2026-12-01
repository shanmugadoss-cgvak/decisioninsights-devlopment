import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

/** Prototype `.ds-card` (app-new.css 9205, 9276): the Overview summary cards. */
export const summaryCardClasses =
  'flex min-w-0 flex-col overflow-hidden rounded-[14px] border border-cf-slate-200 bg-card shadow-[var(--pv-cf-shadow-card)]';

/** Prototype `.rail-widget-head.ds-head` (app-new.css 9114–9118, 9278–9279). */
export function SummaryCardHead({
  id,
  icon: Icon,
  iconClassName,
  title,
  subtitle,
  aside,
}: {
  readonly id: string;
  readonly icon: LucideIcon;
  readonly iconClassName?: string;
  readonly title: string;
  readonly subtitle: ReactNode;
  readonly aside?: ReactNode;
}) {
  return (
    <header
      className={cn(
        'grid flex-none items-center gap-2.5 border-b border-brand-100 bg-[image:var(--pv-cf-card-head-bg)] px-2.5 pt-[9px] pb-[7px]',
        aside ? 'grid-cols-[34px_1fr_auto]' : 'grid-cols-[34px_1fr]',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'grid size-[34px] place-items-center rounded-full bg-card text-brand-600 shadow-xs [&_svg]:size-[18px]',
          iconClassName,
        )}
      >
        <Icon />
      </span>
      <div className="min-w-0">
        <h3 id={id} className="m-0 text-md leading-[1.25] font-extrabold text-text">
          {title}
        </h3>
        <p className="m-0 mt-0.5 text-[11px] leading-[1.35] text-muted">{subtitle}</p>
      </div>
      {aside}
    </header>
  );
}

export type ChipTone = 'blue' | 'green' | 'amber' | 'grey' | 'red';

const CHIP_TONES: Record<ChipTone, string> = {
  blue: 'border-cf-blue-200 bg-cf-blue-50 text-cf-blue-700',
  green: 'border-cf-green-200 bg-cf-green-soft text-cf-green-800',
  amber: 'border-cf-amber-200 bg-cf-amber-50 text-cf-amber-800',
  grey: 'border-cf-slate-200 bg-cf-slate-100 text-cf-slate-600',
  red: 'border-cf-red-200 bg-cf-red-50 text-cf-red-700',
};

/** Prototype `.ds-chip` (app-new.css 9224–9229, 10952–10953). */
export function Chip({
  tone,
  icon: Icon,
  title,
  children,
}: {
  readonly tone: ChipTone;
  readonly icon: LucideIcon;
  readonly title?: string;
  readonly children: ReactNode;
}) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center gap-[5px] rounded-pill border px-[9px] py-0.5 text-xs leading-[18px] font-bold whitespace-nowrap [&_svg]:size-3',
        CHIP_TONES[tone],
      )}
    >
      <Icon aria-hidden="true" />
      {children}
    </span>
  );
}
