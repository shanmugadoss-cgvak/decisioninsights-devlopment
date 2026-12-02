import { ChevronDown, ChevronUp, MessageCircleQuestion, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';

/**
 * The Reflection Questions card frame inside Decision (prototype `.decision-rq`,
 * claim-file-process-new.html 631–670, app-new.css 9681–9832, 10821–10827): icon, title with
 * the AI count, a status line, actions or pills on the right, the chevron, then the body.
 */
export function RqCard({
  id,
  title,
  aiCount,
  status,
  right,
  collapsible,
  collapsed,
  onToggleCollapsed,
  bodyId,
  children,
}: {
  readonly id?: string;
  readonly title: string;
  readonly aiCount: number;
  /** The status line under the title. */
  readonly status: ReactNode;
  /** Header buttons or status pills. */
  readonly right?: ReactNode;
  readonly collapsible: boolean;
  readonly collapsed: boolean;
  readonly onToggleCollapsed: () => void;
  readonly bodyId: string;
  readonly children: ReactNode;
}) {
  const { t } = useTranslation();
  const titleId = `${bodyId}-title`;
  return (
    <section
      id={id}
      aria-labelledby={titleId}
      tabIndex={-1}
      className="mx-3 mb-3 flex scroll-mt-24 flex-col rounded-[14px] border border-cf-blue-200 bg-[image:var(--pv-rq-card-bg)] shadow-[var(--pv-rq-card-shadow)] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none"
    >
      <header
        className={cn(
          'flex flex-wrap items-center gap-x-2.5 gap-y-2 rounded-t-[13px] bg-[image:var(--pv-rq-head-bg)] px-2.5 pt-[9px] pb-[7px]',
          collapsed ? 'rounded-b-[13px]' : 'border-b border-cf-blue-200',
        )}
      >
        <span
          aria-hidden="true"
          className="grid size-[34px] flex-[0_0_34px] place-items-center rounded-full bg-card text-cf-blue-600 shadow-[var(--shadow-xs)] [&_svg]:size-[18px]"
        >
          <MessageCircleQuestion />
        </span>
        <div className="min-w-0 flex-[1_0_auto]">
          <h3
            id={titleId}
            className="m-0 flex items-center gap-2 text-md leading-[1.25] font-extrabold whitespace-nowrap text-text"
          >
            <span>{title}</span>
            {aiCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-pill bg-cf-blue-50 px-2 py-px text-[10.5px] leading-[1.5] font-bold text-cf-blue-700 [&_svg]:size-[11px]">
                <Sparkles aria-hidden="true" />
                <span>
                  <b className="font-black">{aiCount}</b> {t('claimFile.reflection.aiGenerated')}
                </span>
              </span>
            )}
          </h3>
          {status}
        </div>
        {right}
        {collapsible && (
          <button
            type="button"
            aria-expanded={!collapsed}
            aria-controls={bodyId}
            aria-label={t(
              collapsed ? 'claimFile.reflection.expand' : 'claimFile.reflection.collapse',
            )}
            onClick={onToggleCollapsed}
            className="grid size-[30px] flex-none cursor-pointer place-items-center rounded-[9px] border border-cf-slate-200 bg-card text-cf-slate-600 hover:border-cf-blue-300 hover:bg-cf-blue-50 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-4"
          >
            {collapsed ? <ChevronDown aria-hidden="true" /> : <ChevronUp aria-hidden="true" />}
          </button>
        )}
      </header>
      <div id={bodyId} hidden={collapsed}>
        {!collapsed && children}
      </div>
    </section>
  );
}

/** The status line (prototype `[data-rq-flow-hint]`). */
export const rqStatusLine = 'm-0 mt-0.5 text-[11px] leading-[1.35] text-muted';
