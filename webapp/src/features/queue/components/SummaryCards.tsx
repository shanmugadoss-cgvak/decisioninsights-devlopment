import type { LucideIcon } from 'lucide-react';
import { BadgeCheck, CalendarClock, Inbox, Timer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AppError } from '@/api';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Skeleton } from '@/components/feedback/Skeleton';
import type { QueueSummary } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatTime } from '@/utils/format';

const ICON_TONES = {
  blue: 'bg-brand-50 text-brand-600',
  red: 'bg-red-bg text-red',
  orange: 'bg-orange-bg text-orange',
  green: 'bg-green-bg text-green',
} as const;

/** Prototype `.metric-card` (app-new.css 3305–3376). */
const cardClasses =
  'flex min-h-[92px] min-w-0 items-center gap-3 rounded-md border border-line-soft bg-card px-4 py-3.5 shadow-[var(--shadow-xs),var(--inset-highlight)]';

function MetricCard({
  icon: Icon,
  tone,
  label,
  value,
  detail,
}: {
  readonly icon: LucideIcon;
  readonly tone: keyof typeof ICON_TONES;
  readonly label: string;
  readonly value: number;
  readonly detail: string;
}) {
  return (
    <article className={cardClasses}>
      <span
        aria-hidden="true"
        className={cn(
          'grid size-[43px] flex-none place-items-center rounded-sm [&_svg]:size-[21px]',
          ICON_TONES[tone],
        )}
      >
        <Icon />
      </span>
      <div className="grid min-w-0 grid-cols-[auto_1fr] items-baseline gap-x-2 gap-y-px">
        <small className="col-span-full text-xs font-semibold text-text-soft">{label}</small>
        <strong className="text-[27px] leading-[1.5] tracking-[-0.04em] text-navy-900">
          {value}
        </strong>
        <span className="truncate text-[11px] text-muted">{detail}</span>
      </div>
    </article>
  );
}

const grid = 'mb-4 grid grid-cols-4 gap-4 max-[1250px]:grid-cols-2';

/** Queue summary cards (DI-FR-DB-02): read-only; skeletons while loading; error with Retry. */
export function SummaryCards({
  summary,
  error,
  onRetry,
}: {
  readonly summary: QueueSummary | undefined;
  readonly error: AppError | null;
  readonly onRetry: () => void;
}) {
  const { t } = useTranslation();

  if (!summary && error) {
    return (
      <section
        aria-label={t('dashboard.summary.label')}
        className="mb-4 rounded-md border border-line-soft bg-card"
      >
        <ErrorState error={error} onRetry={onRetry} className="p-4" />
      </section>
    );
  }

  if (!summary) {
    return (
      <section aria-label={t('dashboard.summary.label')} aria-busy="true" className={grid}>
        <span className="sr-only">{t('common.loading')}</span>
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className={cardClasses}>
            <Skeleton className="size-[43px] flex-none rounded-sm" />
            <div className="grid flex-1 gap-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-6 w-10" />
            </div>
          </div>
        ))}
      </section>
    );
  }

  return (
    <section aria-label={t('dashboard.summary.label')} className={grid}>
      <MetricCard
        icon={Inbox}
        tone="blue"
        label={t('dashboard.summary.myQueue')}
        value={summary.assigned}
        detail={t('dashboard.summary.claimsAssigned')}
      />
      <MetricCard
        icon={CalendarClock}
        tone="red"
        label={t('dashboard.summary.dueToday')}
        value={summary.dueToday}
        detail={t('dashboard.summary.highPriority', { count: summary.dueTodayHighPriority })}
      />
      <MetricCard
        icon={Timer}
        tone="orange"
        label={t('dashboard.summary.inProgress')}
        value={summary.inProgress}
        detail={t('dashboard.summary.avgAge', { days: summary.inProgressAvgAgeDays })}
      />
      <MetricCard
        icon={BadgeCheck}
        tone="green"
        label={t('dashboard.summary.completedToday')}
        value={summary.completedToday}
        detail={
          summary.lastCompletedAt
            ? t('dashboard.summary.lastAt', { time: formatTime(summary.lastCompletedAt) })
            : t('dashboard.summary.noneYet')
        }
      />
    </section>
  );
}
