import type { LucideIcon } from 'lucide-react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';

export interface SectionCardProps {
  readonly id: string;
  readonly icon: LucideIcon;
  /** Gradient of the icon box (each section has its own in the prototype). */
  readonly iconBackground: string;
  /** Overrides the icon box shadow (each section has its own glow). */
  readonly iconClassName?: string;
  readonly title: string;
  readonly subtitle: string;
  /** Buttons between the title and Collapse (e.g. the Overview tabs). */
  readonly actions?: ReactNode;
  /** Buttons shown also while collapsed (e.g. Decision's View Responses). */
  readonly persistentActions?: ReactNode;
  readonly expanded: boolean;
  readonly onToggle: () => void;
  readonly headerClassName?: string;
  readonly className?: string;
  readonly children: ReactNode;
}

/**
 * A claim-file section: card, gradient header with icon, title and subtitle, actions, and
 * Collapse / Expand (prototype `.adjudicator-decision-header`, `.section-collapse-btn`,
 * app-new.css 8411–8527; docs/03 §5). Reused by Eligibility Recommendation and Decision.
 */
export function SectionCard({
  id,
  icon: Icon,
  iconBackground,
  iconClassName,
  title,
  subtitle,
  actions,
  persistentActions,
  expanded,
  onToggle,
  headerClassName,
  className,
  children,
}: SectionCardProps) {
  const { t } = useTranslation();
  const titleId = `${id}-title`;
  const bodyId = `${id}-body`;

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        'relative overflow-hidden rounded-lg border border-line-soft bg-card shadow-[var(--shadow-sm),var(--inset-highlight)]',
        className,
      )}
    >
      <header
        className={cn(
          'flex items-center justify-between gap-3 border-b border-cf-slate-200 bg-[image:var(--pv-cf-header-bg)] px-3.5',
          headerClassName,
        )}
      >
        <div className="flex min-w-0 flex-[1_1_190px] items-center gap-2.5">
          <span
            aria-hidden="true"
            className={cn(
              'grid size-[34px] flex-none place-items-center rounded-sm border border-[var(--pv-cf-icon-border)] text-text-inverse shadow-[var(--pv-cf-icon-shadow)] [&_svg]:size-4',
              iconClassName,
            )}
            style={{ backgroundImage: iconBackground }}
          >
            <Icon />
          </span>
          <div className="grid min-w-0 gap-px">
            <h2
              id={titleId}
              className="m-0 text-md leading-[1.15] font-extrabold tracking-[-0.02em] text-text"
            >
              {title}
            </h2>
            <span className="truncate text-[11px] leading-[1.3] text-cf-slate-500">{subtitle}</span>
          </div>
        </div>
        <div className="ml-auto flex max-w-full items-center gap-2 whitespace-nowrap">
          {persistentActions}
          {expanded && actions}
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={bodyId}
            aria-label={t(
              expanded ? 'claimFile.section.collapseLabel' : 'claimFile.section.expandLabel',
              { section: title },
            )}
            onClick={onToggle}
            className="inline-flex min-h-7 min-w-[115px] cursor-pointer items-center justify-center gap-[5px] rounded-pill border border-cf-slate-200 bg-card px-[11px] py-[5px] text-[11px] leading-none font-bold text-cf-blue-800 shadow-[var(--pv-cf-shadow-pill)] hover:border-cf-blue-300 hover:bg-cf-blue-50 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none active:scale-[0.98] [&_svg]:size-3.5"
          >
            <span>{t(expanded ? 'claimFile.section.collapse' : 'claimFile.section.expand')}</span>
            {expanded ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
          </button>
        </div>
      </header>
      <div id={bodyId} hidden={!expanded} className="relative bg-card">
        {expanded && children}
      </div>
    </section>
  );
}
