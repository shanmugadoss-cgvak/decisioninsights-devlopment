import * as RadixPopover from '@radix-ui/react-popover';
import { Info } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ReadinessIssue, ReadinessPart } from '@/types/models';
import { cn } from '@/utils/cn';

export type ReadinessTone = 'ok' | 'warn' | 'bad';

/** Red below 60 %, amber 60–79 %, green from 80 % (docs/03 §6.2; prototype 3480). */
export function readinessTone(percent: number): ReadinessTone {
  if (percent >= 80) return 'ok';
  if (percent >= 60) return 'warn';
  return 'bad';
}

const METER = {
  ok: 'border-[var(--pv-cf-meter-green-line)] bg-[var(--pv-cf-meter-green-soft)] text-[var(--pv-cf-meter-green-text)] [&>i]:bg-[var(--pv-cf-meter-green-fill)]',
  warn: 'border-[var(--pv-cf-meter-amber-line)] bg-[var(--pv-cf-meter-amber-soft)] text-[var(--pv-cf-meter-amber-text)] [&>i]:bg-[var(--pv-cf-meter-amber-fill)]',
  bad: 'border-[var(--pv-cf-meter-red-line)] bg-[var(--pv-cf-meter-red-soft)] text-[var(--pv-cf-meter-red-text)] [&>i]:bg-[var(--pv-cf-meter-red-fill)]',
} as const;

const SCORE = {
  ok: 'bg-cf-green-100 text-cf-green-800',
  warn: 'bg-cf-amber-100 text-cf-amber-800',
  bad: 'bg-cf-red-100 text-cf-red-700',
} as const;

/** How long the breakdown stays after the pointer leaves, so it can move onto the popover. */
const CLOSE_DELAY_MS = 150;

/**
 * Adjudication Readiness bar with (i) and the breakdown popover (DI-FR-OV-05; prototype
 * `.ds-meter`, `setupReadinessPopover`, prototype-new.js 3459–3509, app-new.css 9264–9269,
 * 10762–10767, 10977–10995, 11324–11328). Opens below the bar on hover or keyboard focus of
 * the bar or (i); unlike the prototype it stays open while the pointer is on it and Esc
 * closes it (WCAG 1.4.13).
 */
export function ReadinessMeter({
  percent,
  issues,
}: {
  readonly percent: number;
  readonly issues: readonly ReadinessIssue[];
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<number | null>(null);
  const popoverId = useId();
  const value = Math.round(percent);
  const tone = readinessTone(value);

  const cancelClose = () => {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const show = () => {
    cancelClose();
    setOpen(true);
  };
  const hideSoon = () => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => {
      setOpen(false);
    }, CLOSE_DELAY_MS);
  };
  useEffect(() => cancelClose, []);

  const triggerProps = {
    onMouseEnter: show,
    onMouseLeave: hideSoon,
    onFocus: show,
    onBlur: hideSoon,
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    },
    'aria-describedby': open ? popoverId : undefined,
  };

  return (
    <RadixPopover.Root open={open}>
      <RadixPopover.Anchor asChild>
        <span className="flex w-full max-w-[320px] min-w-0 items-center">
          {/* Focusable (as in the prototype) so keyboard users can open the breakdown. */}
          <span
            role="meter"
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
            aria-valuenow={value}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t('claimFile.insights.meterLabel', { value })}
            {...triggerProps}
            className={cn(
              'relative block h-4 w-full cursor-help overflow-hidden rounded-pill border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pv-cf-info-outline)]',
              METER[tone],
            )}
          >
            <i
              aria-hidden="true"
              className="absolute inset-y-0 left-0 block rounded-l-[7px]"
              style={{ width: `${String(value)}%` }}
            />
            <span
              aria-hidden="true"
              className="relative grid h-full place-items-center text-[10.5px] leading-4 font-extrabold"
            >
              {value}%
            </span>
          </span>
        </span>
      </RadixPopover.Anchor>
      <button
        type="button"
        aria-label={t('claimFile.insights.infoLabel')}
        {...triggerProps}
        className="grid size-[22px] flex-none cursor-help place-items-center rounded-full border border-brand-200 bg-card p-0 text-brand-600 hover:bg-brand-50 hover:text-brand-700 focus-visible:bg-brand-50 focus-visible:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pv-cf-info-outline)] [&_svg]:size-[13px]"
      >
        <Info aria-hidden="true" />
      </button>
      <RadixPopover.Portal>
        <RadixPopover.Content
          id={popoverId}
          role="tooltip"
          side="bottom"
          align="start"
          sideOffset={10}
          collisionPadding={8}
          avoidCollisions={false}
          onOpenAutoFocus={(event) => {
            // Keep focus on the bar or (i); the popover only describes it.
            event.preventDefault();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
          }}
          onEscapeKeyDown={() => {
            setOpen(false);
          }}
          onMouseEnter={show}
          onMouseLeave={hideSoon}
          className="z-[1200] w-[min(440px,calc(100vw-16px))] animate-pop-in rounded-[12px] border border-cf-blue-200 bg-card px-3.5 py-3 text-xs text-cf-slate-700 shadow-[var(--pv-ready-pop-shadow)]"
        >
          <ReadinessBreakdown percent={value} issues={issues} />
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}

function Cell({ part }: { readonly part: ReadinessPart }) {
  const { t } = useTranslation();
  if (part.of === 0) {
    return <span className="text-cf-slate-400">{t('claimFile.insights.breakdown.none')}</span>;
  }
  return (
    <>
      <b className="font-bold text-cf-slate-900">{part.got}</b>/{part.of}
    </>
  );
}

function Score({ percent, large = false }: { readonly percent: number; readonly large?: boolean }) {
  const value = Math.round(percent);
  return (
    <span
      className={cn(
        'inline-block rounded-pill font-extrabold',
        large ? 'px-2.5 text-sm leading-[24px]' : 'px-2 text-[11px] leading-[18px]',
        SCORE[readinessTone(value)],
      )}
    >
      {value}%
    </span>
  );
}

export function ReadinessBreakdown({
  percent,
  issues,
}: {
  readonly percent: number;
  readonly issues: readonly ReadinessIssue[];
}) {
  const { t } = useTranslation();
  const head =
    'px-1.5 pb-1 text-center text-[10.5px] font-bold tracking-[0.03em] text-cf-slate-500 uppercase';
  const cell = 'border-t border-cf-slate-100 px-1.5 py-[5px] text-center';
  return (
    <>
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <b className="text-sm font-extrabold text-cf-slate-900">
          {t('claimFile.insights.breakdown.title')}
        </b>
        <Score percent={percent} large />
      </div>
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th scope="col" className={cn(head, 'text-left')}>
              {t('claimFile.insights.breakdown.issue')}
            </th>
            <th scope="col" className={head}>
              {t('claimFile.insights.breakdown.facts')}
            </th>
            <th scope="col" className={head}>
              {t('claimFile.insights.breakdown.documents')}
            </th>
            <th
              scope="col"
              className={head}
              title={t('claimFile.insights.breakdown.questionsTitle')}
            >
              {t('claimFile.insights.breakdown.questions')}
            </th>
            <th scope="col" className={head}>
              {t('claimFile.insights.breakdown.readiness')}
            </th>
          </tr>
        </thead>
        <tbody>
          {issues.map((issue) => (
            <tr key={issue.area}>
              <th scope="row" className={cn(cell, 'text-left font-bold text-cf-slate-900')}>
                {issue.label}
              </th>
              <td className={cell}>
                <Cell part={issue.facts} />
              </td>
              <td className={cell}>
                <Cell part={issue.documents} />
              </td>
              <td className={cell}>
                <Cell part={issue.questions} />
              </td>
              <td className={cell}>
                <Score percent={issue.percent} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="m-0 mt-2 text-[11.5px] leading-[1.45] text-cf-slate-500">
        {t('claimFile.insights.breakdown.note')}
      </p>
    </>
  );
}
