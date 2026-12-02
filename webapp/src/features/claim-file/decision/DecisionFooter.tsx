import { CircleCheckBig, StickyNote } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { buttonClasses } from '@/components/ui/Button';
import { ConfirmPopover } from '@/components/ui/ConfirmPopover';
import { HoverTip } from '@/components/ui/HoverTip';
import { DECISION_NOTE_MAX } from '@/types/api/claims';
import { cn } from '@/utils/cn';

export const NOTES_MAX = DECISION_NOTE_MAX;

/**
 * Adjudicator Notes and Complete (DI-FR-CP-01 … -08; docs/03 §11; prototype
 * claim-file-process-new.html 827–837, prototype-new.js 1694–1800, 2121–2134, app-new.css
 * 8888–8970, 11421–11445). The note is optional (≤ 2,000 characters, live counter). Complete
 * asks the section to check the issues first (`onComplete`); the section opens the
 * confirmation when every issue is submitted. While the decision is locked, or once it is
 * completed, both are unavailable and say why on hover and keyboard focus ("Adjudication
 * process locked" / "Decision submitted"). Focus stays on them (aria-disabled), so the reason
 * can be read with the keyboard.
 */
export function DecisionFooter({
  locked,
  completed,
  note,
  onNoteChange,
  confirmOpen,
  onConfirmOpenChange,
  highFlags,
  onComplete,
  onConfirm,
}: {
  /** The reflection step locks the decision (the footer is faded). */
  readonly locked: boolean;
  /** The decision is completed: the claim is read-only (DI-FR-CP-06, -07). */
  readonly completed: boolean;
  readonly note: string;
  readonly onNoteChange: (note: string) => void;
  readonly confirmOpen: boolean;
  readonly onConfirmOpenChange: (open: boolean) => void;
  /** Open High-severity flags: a warning in the confirmation, never a block (DI-FR-CP-08). */
  readonly highFlags: number;
  readonly onComplete: () => void;
  readonly onConfirm: () => void;
}) {
  const { t } = useTranslation();
  const notesId = useId();
  const countId = useId();
  const reasonId = useId();
  const unavailable = locked || completed;
  const reason = completed
    ? t('claimFile.decision.submittedTip')
    : locked
      ? t('claimFile.decision.locked')
      : '';
  const describedBy = (own?: string) =>
    [own, unavailable ? reasonId : undefined].filter(Boolean).join(' ') || undefined;

  const notes = (
    <textarea
      id={notesId}
      rows={3}
      maxLength={NOTES_MAX}
      value={note}
      readOnly={unavailable}
      aria-disabled={unavailable || undefined}
      aria-describedby={describedBy(countId)}
      placeholder={t('claimFile.decision.notes.placeholder')}
      onChange={(event) => {
        if (!unavailable) onNoteChange(event.target.value);
      }}
      className={cn(
        'mb-5 block min-h-[84px] w-full resize-y rounded-sm border border-cf-slate-300 px-3 py-2.5 text-xs leading-[1.5] text-text placeholder:text-[var(--pv-dec-notes-placeholder)] focus-visible:border-cf-blue-300 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none',
        unavailable ? 'cursor-not-allowed bg-cf-slate-50 opacity-50' : 'bg-card',
      )}
    />
  );

  return (
    <div
      className={cn(
        'mx-3 mb-[30px] grid gap-1.5 rounded-sm border border-cf-slate-200 bg-[image:var(--pv-dec-notes-bg)] px-3 py-2.5 shadow-[var(--pv-dec-notes-shadow)]',
        locked && !completed && 'opacity-55',
      )}
      data-decision-footer=""
      // Faded on purpose while locked, as in the prototype (contrast finding, docs/03 §17.3).
      data-locked-fade={(locked && !completed) || undefined}
    >
      <div className="flex items-center justify-between gap-2.5">
        <label
          htmlFor={notesId}
          className="inline-flex items-center gap-[7px] text-[11px] leading-[1.5] font-bold tracking-[0.08em] text-text-soft uppercase [&_svg]:size-[13px] [&_svg]:text-cf-slate-500"
        >
          <StickyNote aria-hidden="true" />
          {t('claimFile.decision.notes.label')}{' '}
          <span className="ml-0.5 text-[10px] font-semibold tracking-normal text-cf-slate-400 normal-case">
            {t('claimFile.decision.notes.optional')}
          </span>
        </label>
        <span
          id={countId}
          className="rounded-pill border border-cf-slate-200 bg-card px-2 py-[3px] text-[11px] leading-[1.5] font-semibold whitespace-nowrap text-cf-slate-500"
        >
          {t(completed ? 'claimFile.decision.notes.countSaved' : 'claimFile.decision.notes.count', {
            count: note.length,
            max: NOTES_MAX,
          })}
        </span>
      </div>
      <HoverTip text={reason} openOnFocus disabled={reason === ''}>
        {notes}
      </HoverTip>
      <span id={reasonId} hidden>
        {reason}
      </span>
      <div className="flex flex-wrap items-center justify-end gap-2.5">
        <ConfirmPopover
          open={confirmOpen}
          onOpenChange={onConfirmOpenChange}
          icon={<CircleCheckBig />}
          eyebrow={t('common.confirm.eyebrow')}
          message={t('claimFile.decision.completeConfirm')}
          note={highFlags > 0 ? t('claimFile.decision.highFlags', { count: highFlags }) : undefined}
          onConfirm={onConfirm}
        >
          <HoverTip text={reason} openOnFocus disabled={reason === ''}>
            <button
              type="button"
              aria-disabled={unavailable || undefined}
              aria-describedby={describedBy()}
              onClick={() => {
                if (!unavailable) onComplete();
              }}
              className={cn(
                buttonClasses.base,
                'h-[38px] min-h-[38px] gap-1.5 rounded-sm px-4 text-[13px] [&_svg]:size-[15px]',
                unavailable
                  ? 'cursor-not-allowed border-cf-slate-400 bg-cf-slate-400 text-text-inverse opacity-75 focus-visible:shadow-[var(--focus-ring)]'
                  : buttonClasses.primary,
              )}
            >
              <CircleCheckBig aria-hidden="true" />
              {t(completed ? 'claimFile.decision.completed' : 'claimFile.decision.complete')}
            </button>
          </HoverTip>
        </ConfirmPopover>
      </div>
    </div>
  );
}
