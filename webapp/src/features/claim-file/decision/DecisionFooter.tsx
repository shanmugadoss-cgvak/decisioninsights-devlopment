import { CircleCheckBig, StickyNote } from 'lucide-react';
import { useId, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { buttonClasses } from '@/components/ui/Button';
import { HoverTip } from '@/components/ui/HoverTip';
import { cn } from '@/utils/cn';

export const NOTES_MAX = 2000;

/**
 * Adjudicator Notes and Complete (docs/03 §10.4; prototype claim-file-process-new.html
 * 820–830, app-new.css 8888–8970, 11421–11445). M9 shows them as in the design: while the
 * decision is locked they are unavailable and say why on hover and keyboard focus; once
 * unlocked they open the later-step note (M10). Focus stays on them (aria-disabled), so the
 * reason can be read with the keyboard.
 */
export function DecisionFooter({
  locked,
  onLater,
}: {
  readonly locked: boolean;
  readonly onLater: () => void;
}) {
  const { t } = useTranslation();
  const notesId = useId();
  const lockId = useId();
  const lockText = t('claimFile.decision.locked');

  const notes = (
    <textarea
      id={notesId}
      rows={3}
      maxLength={NOTES_MAX}
      readOnly
      aria-disabled={locked || undefined}
      aria-describedby={locked ? lockId : undefined}
      placeholder={t('claimFile.decision.notes.placeholder')}
      onClick={() => {
        if (!locked) onLater();
      }}
      onKeyDown={(event) => {
        if (!locked && event.key === 'Enter') {
          event.preventDefault();
          onLater();
        }
      }}
      className={cn(
        'mb-5 block min-h-[84px] w-full resize-y rounded-sm border border-cf-slate-300 px-3 py-2.5 text-xs leading-[1.5] text-text placeholder:text-[var(--pv-dec-notes-placeholder)] focus-visible:border-cf-blue-300 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none',
        locked ? 'cursor-not-allowed bg-cf-slate-50 opacity-50' : 'bg-card',
      )}
    />
  );

  return (
    <div
      className={cn(
        'mx-3 mb-[30px] grid gap-1.5 rounded-sm border border-cf-slate-200 bg-[image:var(--pv-dec-notes-bg)] px-3 py-2.5 shadow-[var(--pv-dec-notes-shadow)]',
        locked && 'opacity-55',
      )}
      // Faded on purpose while locked, as in the prototype (contrast finding, docs/03 §17.3).
      data-locked-fade={locked || undefined}
    >
      <div className="flex items-center justify-between gap-2.5">
        <label
          htmlFor={notesId}
          className="inline-flex items-center gap-[7px] text-[11px] leading-[1.5] font-bold tracking-[0.08em] text-text-soft uppercase [&_svg]:size-[13px] [&_svg]:text-cf-slate-500"
        >
          <StickyNote aria-hidden="true" />
          {t('claimFile.decision.notes.label')}
          <span className="ml-0.5 text-[10px] font-semibold tracking-normal text-cf-slate-400 normal-case">
            {t('claimFile.decision.notes.optional')}
          </span>
        </label>
        <span className="rounded-pill border border-cf-slate-200 bg-card px-2 py-[3px] text-[11px] leading-[1.5] font-semibold whitespace-nowrap text-cf-slate-500">
          {t('claimFile.decision.notes.count', { count: 0, max: NOTES_MAX })}
        </span>
      </div>
      <LockTip locked={locked} text={lockText}>
        {notes}
      </LockTip>
      <span id={lockId} hidden>
        {lockText}
      </span>
      <div className="flex flex-wrap items-center justify-end gap-2.5">
        <LockTip locked={locked} text={lockText}>
          <button
            type="button"
            aria-disabled={locked || undefined}
            aria-describedby={locked ? lockId : undefined}
            onClick={() => {
              if (!locked) onLater();
            }}
            className={cn(
              buttonClasses.base,
              'h-[38px] min-h-[38px] gap-1.5 rounded-sm px-4 text-[13px] [&_svg]:size-[15px]',
              locked
                ? 'border-cf-slate-400 bg-cf-slate-400 text-text-inverse opacity-75 focus-visible:shadow-[var(--focus-ring)]'
                : buttonClasses.primary,
            )}
          >
            <CircleCheckBig aria-hidden="true" />
            {t('claimFile.decision.complete')}
          </button>
        </LockTip>
      </div>
    </div>
  );
}

/** "Adjudication process locked" on hover and keyboard focus while locked (docs/03 §2.5). */
export function LockTip({
  locked,
  text,
  children,
}: {
  readonly locked: boolean;
  readonly text: string;
  readonly children: ReactElement;
}) {
  return (
    <HoverTip text={text} openOnFocus disabled={!locked}>
      {children}
    </HoverTip>
  );
}
