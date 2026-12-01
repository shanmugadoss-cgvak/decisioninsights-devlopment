import { ArrowRight, Paperclip, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { buttonClasses } from '@/components/ui/Button';
import { closeButtonClasses } from '@/components/ui/IconButton';
import { Sheet, SheetClose, SheetTitle } from '@/components/ui/Sheet';
import { routes } from '@/constants/routes';
import type { QueueRow } from '@/types/models';
import { cn } from '@/utils/cn';
import {
  dueDay,
  formatConfidence,
  formatLongDate,
  formatMoney,
  formatShortDate,
  formatTime,
} from '@/utils/format';

/**
 * Claim drawer (DI-FR-DB-10; prototype adjudicator-dashboard.html 153–178, app-new.css
 * 4033–4178). Shows the row already loaded — no extra call. Empty agency fields are hidden.
 */
export function ClaimDrawer({
  row,
  now,
  onClose,
}: {
  readonly row: QueueRow | null;
  readonly now: Date;
  readonly onClose: () => void;
}) {
  return (
    <Sheet
      open={row !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {row && <DrawerContent row={row} now={now} />}
    </Sheet>
  );
}

function DrawerContent({ row, now }: { readonly row: QueueRow; readonly now: Date }) {
  const { t } = useTranslation();
  const day = dueDay(row.dueAt, now);
  const dueDate = day === 'other' ? formatShortDate(row.dueAt) : t(`dashboard.due.${day}`);
  const facts: [string, string][] = [
    [t('dashboard.drawer.issue'), row.issueLabel],
    [t('dashboard.drawer.benefitWeek'), formatLongDate(row.benefitWeekEnding)],
    [t('dashboard.drawer.claimAmount'), formatMoney(row.claimAmount)],
    [t('dashboard.drawer.employer'), row.employerName],
    [
      t('dashboard.drawer.filed'),
      `${formatShortDate(row.filedAt)} · ${t(row.filedOnTime ? 'dashboard.drawer.onTime' : 'dashboard.drawer.late')}`,
    ],
    [t('dashboard.drawer.due'), `${dueDate} · ${formatTime(row.dueAt)}`],
  ];

  return (
    <>
      <header className="flex items-start justify-between gap-4 border-b border-line-soft p-6">
        <div className="min-w-0">
          <p className="m-0 mb-[5px] text-[10px] leading-tight font-extrabold tracking-[0.1em] text-brand-600 uppercase">
            {t('dashboard.drawer.eyebrow')}
          </p>
          <SheetTitle className="mt-0.5 mb-[5px] text-[21px] leading-tight font-bold tracking-[-0.025em] text-text">
            {row.claimantName}
          </SheetTitle>
          <span className="text-[11px] text-muted">{row.claimId}</span>
        </div>
        <SheetClose
          aria-label={t('dashboard.drawer.close')}
          className={cn(
            'grid cursor-pointer place-items-center focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none',
            closeButtonClasses,
          )}
        >
          <X aria-hidden="true" />
        </SheetClose>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-[22px]">
        {/* mb-5: Pico's default section margin in the prototype (drawer sections, 20 px). */}
        <section className="mb-5 border-b border-line-soft pb-5">
          <h3 className="m-0 mb-[15px] text-sm leading-tight font-bold text-text">
            {t('dashboard.drawer.overview')}
          </h3>
          <dl className="m-0 grid gap-[13px]">
            {facts
              .filter(([, value]) => value.trim() !== '')
              .map(([label, value]) => (
                <div key={label} className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 text-xs">
                  <dt className="text-muted">{label}</dt>
                  <dd className="m-0 font-semibold text-text">{value}</dd>
                </div>
              ))}
          </dl>
        </section>

        <section className="py-5">
          <h3 className="m-0 mb-[15px] text-sm leading-tight font-bold text-text">
            {t('dashboard.drawer.assessment')}
          </h3>
          <div>
            <span className="flex justify-between text-xs text-text-soft">
              <b>{t('dashboard.drawer.confidence')}</b>
              <strong className="text-green-strong">{formatConfidence(row.confidence)}</strong>
            </span>
            <i
              aria-hidden="true"
              className="mt-[9px] block h-[7px] overflow-hidden rounded-pill bg-line-soft"
            >
              <b
                className="block h-full rounded-[inherit] bg-green transition-[width] duration-[180ms]"
                style={{ width: `${String(row.confidence ?? 0)}%` }}
              />
            </i>
          </div>
          <div className="mt-[18px] flex items-center gap-2.5 rounded-sm bg-surface-subtle p-[13px]">
            <Paperclip aria-hidden="true" className="size-[18px] flex-none text-brand-600" />
            <span className="block">
              <strong className="block text-xs text-text">
                {t('dashboard.drawer.documents', { count: row.documentCount })}
              </strong>
              {row.latestNote && (
                <small className="mt-0.5 block text-[10px] text-muted">{row.latestNote}</small>
              )}
            </span>
          </div>
        </section>
      </div>

      <footer className="border-t border-line-soft px-6 py-[18px]">
        <Link
          to={routes.claim(row.claimId)}
          className={cn(buttonClasses.base, buttonClasses.primary, 'w-full no-underline')}
        >
          {t('dashboard.drawer.reviewClaim')}
          <ArrowRight aria-hidden="true" />
        </Link>
      </footer>
    </>
  );
}
