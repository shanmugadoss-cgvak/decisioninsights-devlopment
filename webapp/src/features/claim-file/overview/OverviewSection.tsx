import type { LucideIcon } from 'lucide-react';
import { FileCheck, LayoutDashboard, MessagesSquare, Paperclip, X } from 'lucide-react';
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';
import { SectionCard } from '../layout/SectionCard';

export type OverviewTab = 'conversation' | 'documents' | 'conclusion';
const TABS: readonly { key: OverviewTab; icon: LucideIcon }[] = [
  { key: 'conversation', icon: MessagesSquare },
  { key: 'documents', icon: Paperclip },
  { key: 'conclusion', icon: FileCheck },
];
const PANEL_ID = 'overview-tab-panel';

/**
 * Overview (DI-FR-OV-01, -02; prototype claim-file-process-new.html 71–88, prototype-new.js
 * 1523–1544, 3891–3916; app-new.css 10036–10069). A tab replaces the summary; the round ✕
 * returns to it; collapsing hides the tabs and expanding always shows the summary.
 */
export function OverviewSection({
  documentCount,
  summary,
  renderTab,
}: {
  readonly documentCount: number | undefined;
  readonly summary: ReactNode;
  /** The content of an open tab (Conversation, Documents, Conclusion). */
  readonly renderTab: (tab: OverviewTab) => ReactNode;
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(true);
  const [tab, setTab] = useState<OverviewTab | null>(null);
  const buttons = useRef(new Map<OverviewTab, HTMLButtonElement>());

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const last = TABS.length - 1;
    const target =
      event.key === 'ArrowRight'
        ? (index + 1) % TABS.length
        : event.key === 'ArrowLeft'
          ? (index + last) % TABS.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null;
    const next = target === null ? undefined : TABS[target];
    if (!next) return;
    event.preventDefault();
    setTab(next.key);
    buttons.current.get(next.key)?.focus();
  };

  const tabs = (
    <div
      role="tablist"
      aria-label={t('claimFile.overview.tabsLabel')}
      className="flex flex-wrap gap-1.5"
    >
      {TABS.map(({ key, icon: Icon }, index) => {
        const selected = tab === key;
        return (
          <button
            key={key}
            ref={(element) => {
              if (element) buttons.current.set(key, element);
            }}
            type="button"
            role="tab"
            id={`overview-tab-${key}`}
            aria-selected={selected}
            aria-controls={selected ? PANEL_ID : undefined}
            // One tab stop: the open tab, or the first one while the summary shows.
            tabIndex={selected || (tab === null && index === 0) ? 0 : -1}
            onClick={() => {
              setTab(key);
            }}
            onKeyDown={(event) => {
              onKeyDown(event, index);
            }}
            className={cn(
              'inline-flex cursor-pointer items-center gap-1.5 rounded-pill border border-cf-slate-200 bg-card px-3 py-[5px] text-sm leading-[1.3] font-medium text-cf-slate-500 shadow-[var(--pv-cf-shadow-pill)] hover:border-cf-slate-300 hover:text-cf-slate-700 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-3.5',
              selected &&
                'border-cf-blue-600 font-bold text-cf-blue-800 shadow-[var(--pv-cf-shadow-tab-active)] hover:border-cf-blue-600 hover:text-cf-blue-800 [&_svg]:text-cf-blue-600',
            )}
          >
            <Icon aria-hidden="true" />
            {t(`claimFile.overview.tabs.${key}`)}
            {key === 'documents' && documentCount !== undefined && (
              <>
                {' '}
                <span
                  className={cn(
                    'rounded-pill bg-cf-slate-200 px-1.5 text-[10.5px] leading-[17px] font-bold text-cf-slate-600',
                    selected && 'bg-cf-blue-50 text-cf-blue-800',
                  )}
                >
                  {documentCount}
                </span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <SectionCard
      id="overview"
      icon={LayoutDashboard}
      iconBackground="var(--pv-cf-overview-icon)"
      title={t('claimFile.overview.title')}
      subtitle={t('claimFile.overview.subtitle')}
      actions={tabs}
      expanded={expanded}
      onToggle={() => {
        setExpanded((value) => !value);
        // Expanding always returns to the summary (DI-FR-OV-01).
        setTab(null);
      }}
      headerClassName="flex-wrap gap-y-2 py-[17px] max-[640px]:[&>div:last-child]:w-full"
      className="mb-3"
    >
      {tab ? (
        <div
          id={PANEL_ID}
          role="tabpanel"
          aria-labelledby={`overview-tab-${tab}`}
          // Scrolls inside the card (app-new.css 9414); the ✕ is placed against the card body,
          // so it stays on the header's edge while the panel scrolls.
          className={cn(
            'max-h-[max(360px,calc(100vh-260px))] [scrollbar-width:thin] [scrollbar-color:var(--pv-cf-slate-300)_transparent] overflow-y-auto px-3 pt-2 pb-3',
            tab === 'conclusion' && 'flex flex-col gap-3.5',
          )}
        >
          <button
            type="button"
            aria-label={t('claimFile.overview.closeTab')}
            title={t('claimFile.overview.closeTabTitle')}
            onClick={() => {
              setTab(null);
            }}
            className="absolute -top-3.5 right-3.5 z-[5] grid size-9 cursor-pointer place-items-center rounded-full border border-cf-slate-300 bg-card text-cf-slate-700 shadow-[var(--pv-cf-shadow-close)] hover:border-cf-red-300 hover:bg-cf-red-50 hover:text-cf-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pv-cf-info-outline)] [&_svg]:size-5 [&_svg]:stroke-[2.4]"
          >
            <X aria-hidden="true" />
          </button>
          {renderTab(tab)}
        </div>
      ) : (
        <div className="flex max-h-[max(360px,calc(100vh-260px))] flex-col gap-3.5 overflow-y-auto px-3 pt-2 pb-3">
          {summary}
        </div>
      )}
    </SectionCard>
  );
}
