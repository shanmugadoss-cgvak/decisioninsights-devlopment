import { CircleCheckBig, Send } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { buttonClasses } from '@/components/ui/Button';
import { HoverTip } from '@/components/ui/HoverTip';
import type { IssueOutcome, OverrideDecision } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatDateTime } from '@/utils/format';
import type { IssueChoice } from './decisionRules';

const DEC_TONES: Record<OverrideDecision, string> = {
  allow: 'border-green-line bg-green-bg text-green-strong',
  deny: 'border-red-line bg-red-bg text-red-strong',
  clear: 'border-line bg-card',
};

/**
 * The note, the summary and Submit of one issue (DI-FR-DC-14, -15; prototype-new.js
 * 3644–3700, 3766–3795, app-new.css 11421–11440, 11636–11648). Submit stays focusable while
 * it can't be used (aria-disabled) and says why on hover and focus; there is no confirmation.
 */
export function SubmitIssueBar({
  issueName,
  choice,
  missingText,
  locked,
  lockText,
  submitted,
  busy,
  onSubmit,
}: {
  readonly issueName: string;
  readonly choice: IssueChoice;
  /** "To record the decision, …" or null when nothing is missing. */
  readonly missingText: string | null;
  readonly locked: boolean;
  readonly lockText: string;
  readonly submitted: {
    readonly outcome: IssueOutcome;
    readonly override: boolean;
    readonly at: string;
  } | null;
  readonly busy: boolean;
  readonly onSubmit: () => void;
}) {
  const { t } = useTranslation();
  const noteId = useId();
  const subtype =
    choice.subtype === null
      ? null
      : (choice.subtype.label ?? t('claimFile.decision.issue.noIssue'));
  const decision =
    choice.decision === null
      ? null
      : choice.decision === 'clear'
        ? t('claimFile.decision.issue.noIssueFound')
        : t(`claimFile.decision.issue.decisions.${choice.decision}`);
  const subtypeText = subtype ?? t('claimFile.decision.issue.subtypeNotChosen');
  const decisionText = decision ?? t('claimFile.decision.issue.decisionNotChosen');

  const unavailable = submitted === null && (locked || missingText !== null || busy);
  const hint = locked ? lockText : missingText;
  const note = submitted
    ? t('claimFile.decision.issue.submittedNote', {
        outcome: t(`claimFile.decision.status.${submitted.outcome}`),
        override: submitted.override ? t('claimFile.decision.issue.override') : '',
        when: formatDateTime(submitted.at),
      })
    : (missingText ?? t('claimFile.decision.issue.saves'));

  const button = (
    <button
      type="button"
      aria-disabled={unavailable || undefined}
      disabled={submitted !== null}
      aria-describedby={noteId}
      aria-busy={busy || undefined}
      aria-label={
        submitted
          ? undefined
          : t('claimFile.decision.issue.submitLabel', {
              issue: issueName,
              subtype: subtypeText,
              decision: decisionText,
            })
      }
      onClick={() => {
        if (!unavailable) onSubmit();
      }}
      className={cn(
        buttonClasses.base,
        'h-[38px] min-h-[38px] gap-2 rounded-[10px] px-4 text-[13px] [&_svg]:size-[15px]',
        submitted
          ? 'cursor-default border-green-line bg-green-bg text-green-strong shadow-none disabled:cursor-default'
          : unavailable
            ? 'border-cf-slate-400 bg-cf-slate-400 text-text-inverse opacity-75 focus-visible:shadow-[var(--focus-ring)]'
            : buttonClasses.primary,
      )}
    >
      {submitted ? <CircleCheckBig aria-hidden="true" /> : <Send aria-hidden="true" />}
      {submitted
        ? t('claimFile.decision.issue.submitted')
        : t('claimFile.decision.issue.submit', { issue: issueName })}
    </button>
  );

  return (
    <div className="mt-3 flex items-center justify-between gap-3.5 border-t border-dashed border-cf-slate-300 pt-3">
      <span
        id={noteId}
        role="status"
        aria-live="polite"
        className={cn(
          'text-xs leading-[1.5] font-semibold',
          submitted
            ? 'text-green-strong'
            : missingText !== null
              ? 'text-cf-amber-700'
              : 'text-muted',
        )}
      >
        {note}
      </span>
      <span className="mr-3 ml-auto inline-flex max-w-[60%] min-w-0 items-center gap-1.5 overflow-hidden rounded-pill border border-line bg-surface-subtle px-3 py-1.5 text-xs leading-[1.2] font-semibold whitespace-nowrap text-text-soft">
        <b className="font-extrabold text-navy-900">{issueName}</b>
        <span aria-hidden="true" className="text-line-strong">
          ·
        </span>
        <span
          className={cn('min-w-0 truncate', subtype === null && 'font-medium text-muted italic')}
        >
          {subtypeText}
        </span>
        <span aria-hidden="true" className="text-line-strong">
          ·
        </span>
        <span
          className={cn(
            'flex-none rounded-pill border px-2 py-px font-bold',
            choice.decision === null
              ? 'border-dashed border-line bg-card font-medium text-muted italic'
              : DEC_TONES[choice.decision],
          )}
        >
          {decisionText}
        </span>
      </span>
      {/* Always wrapped, so the button keeps focus when the tip comes and goes. */}
      <HoverTip text={hint ?? ''} openOnFocus disabled={hint === null || !unavailable}>
        {button}
      </HoverTip>
    </div>
  );
}
