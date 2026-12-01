import { Pin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Tabs } from '@/components/ui/Tabs';
import type { QueueTab } from '@/types/api/queue';
import type { QueueCounts } from '@/types/models';
import { cn } from '@/utils/cn';

const TAB_COUNT_KEY = {
  all: 'all',
  new: 'new',
  in_progress: 'inProgress',
  completed: 'completed',
  pinned: 'pinned',
} as const satisfies Record<QueueTab, keyof QueueCounts>;

const TABS: readonly QueueTab[] = ['all', 'new', 'in_progress', 'completed', 'pinned'];

/**
 * Status tabs with counts for the current filters, and the filed-range label
 * (DI-FR-DB-06; prototype `.claim-filter-tabs`, app-new.css 3767–3837). The label sits
 * next to the tab list, not inside it, so the list holds tabs only (ARIA tablist).
 */
export function StatusTabs({
  selected,
  onSelect,
  counts,
  rangeDays,
  panelId,
}: {
  readonly selected: QueueTab;
  readonly onSelect: (tab: QueueTab) => void;
  readonly counts: QueueCounts | undefined;
  readonly rangeDays: number;
  readonly panelId: string;
}) {
  const { t } = useTranslation();

  return (
    <div className="flex [scrollbar-width:thin] gap-3 overflow-x-auto border-b border-line bg-card px-[18px] py-1.5">
      <Tabs
        label={t('dashboard.tabs.label')}
        panelId={panelId}
        selected={selected}
        onSelect={onSelect}
        className="flex flex-none gap-3"
        items={TABS.map((tab) => {
          const count = counts?.[TAB_COUNT_KEY[tab]];
          const label = t(`dashboard.tabs.${tab}`);
          // The visible text is the accessible name ("New 3"), WCAG 2.5.3.
          return {
            key: tab,
            label: (
              <>
                {tab === 'pinned' && <Pin aria-hidden="true" />}
                {label}{' '}
                <span className="grid h-[18px] min-w-[18px] place-items-center rounded-pill bg-surface-subtle px-[5px] text-[9px]">
                  {count ?? '–'}
                </span>
              </>
            ),
          };
        })}
        tabClassName={(isSelected) =>
          cn(
            'relative inline-flex min-h-8 flex-none items-center gap-[7px] rounded-pill border border-transparent bg-surface-subtle px-[11px] text-[11px] font-semibold text-muted hover:border-line hover:bg-surface-hover hover:text-navy-900 [&_svg]:size-3',
            isSelected &&
              'border-brand-300 bg-brand-50 font-bold text-brand-700 shadow-xs hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 [&>span]:bg-brand-50 [&>span]:text-brand-700',
          )
        }
      />
      <p className="m-0 ml-auto flex-none self-center px-1 text-[11px] font-bold whitespace-nowrap text-text-soft">
        {t('dashboard.tabs.range', { count: rangeDays })}
      </p>
    </div>
  );
}
