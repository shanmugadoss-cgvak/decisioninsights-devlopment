import { Check, PhoneCall, PhoneMissed } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { CALL_NOTE_MAX } from '@/types/api/claims';
import type { ReflectionState } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatDateTime } from '@/utils/format';
import { rqLabel, rqRow } from './QuestionList';
import { attemptLimitReached, currentAttempt, missedCalls } from './reflectionRules';

export type CallOutcome = 'answered' | 'no_answer';

const option =
  'inline-flex cursor-pointer items-center gap-[7px] rounded-pill border border-[var(--pv-rq-call-opt-border)] bg-card px-3 py-1.5 text-[12.5px] leading-[1.5] font-semibold text-cf-slate-700 transition-[border-color,background-color] duration-150 hover:border-cf-blue-200 hover:bg-[var(--pv-rq-call-opt-hover)] has-checked:border-[var(--pv-rq-call-opt-on-border)] has-checked:bg-cf-blue-50 has-checked:text-cf-blue-900 has-focus-visible:shadow-[var(--focus-ring)] has-disabled:cursor-not-allowed has-disabled:opacity-50 has-disabled:hover:border-[var(--pv-rq-call-opt-border)] has-disabled:hover:bg-card motion-reduce:transition-none [&_svg]:size-3.5';
const radio =
  'size-4 flex-none cursor-pointer appearance-none rounded-full border border-[var(--pv-rq-check-border)] bg-card shadow-[var(--shadow-xs)] checked:border-[5px] checked:border-[var(--pv-rq-check-on)] focus-visible:outline-none disabled:cursor-not-allowed';

/**
 * The "Call claimant" row of Call Claimant (docs/03 §9.3 #2–#7; prototype
 * claim-file-process-new.html 679–696, app-new.css 9783–9807, 10259–10263, 11358–11362):
 * the call outcome, the attempt counter, the message left after an unanswered call and the
 * calls logged so far. The call-back date and the limit come from the server (G10).
 */
export function CallRow({
  state,
  outcome,
  onOutcome,
  messageLeft,
  onMessageLeft,
  note,
  onNote,
  busy,
}: {
  readonly state: ReflectionState;
  readonly outcome: CallOutcome | null;
  readonly onOutcome: (outcome: CallOutcome) => void;
  readonly messageLeft: boolean;
  readonly onMessageLeft: (value: boolean) => void;
  readonly note: string;
  readonly onNote: (value: string) => void;
  readonly busy: boolean;
}) {
  const { t } = useTranslation();
  const labelId = useId();
  const name = useId();
  const limit = attemptLimitReached(state);
  const missed = missedCalls(state);
  const callBackBy = state.callBackBy ?? state.callWindowEndsAt;
  const windowEnd = state.callWindowEndsAt ?? callBackBy;
  const message = (date: string | null) =>
    date === null
      ? null
      : t('claimFile.reflection.call.messageLeft', { date: formatDateTime(date) });

  return (
    <div className={rqRow}>
      <span className={rqLabel} id={labelId}>
        {t('claimFile.reflection.call.label')}
      </span>
      <div className="grid min-w-0 gap-2">
        <div
          role="radiogroup"
          aria-label={t('claimFile.reflection.call.outcome')}
          className="flex flex-wrap items-center gap-2"
        >
          {(['answered', 'no_answer'] as const).map((value) => (
            <label key={value} className={option}>
              <input
                type="radio"
                name={name}
                value={value}
                checked={outcome === value}
                disabled={busy || limit}
                onChange={() => {
                  onOutcome(value);
                }}
                className={radio}
              />
              {value === 'answered' ? (
                <PhoneCall aria-hidden="true" className="text-[var(--pv-rq-call-answered)]" />
              ) : (
                <PhoneMissed aria-hidden="true" className="text-[var(--pv-rq-call-missed)]" />
              )}
              {t(
                value === 'answered'
                  ? 'claimFile.reflection.call.answered'
                  : 'claimFile.reflection.call.noAnswer',
              )}
            </label>
          ))}
          <span
            className={cn(
              'ml-1 self-center rounded-pill px-2.5 py-0.5 text-[11px] leading-[1.5] font-bold whitespace-nowrap',
              limit ? 'bg-cf-red-50 text-cf-red-700' : 'bg-cf-slate-100 text-cf-slate-500',
            )}
          >
            {t('claimFile.reflection.call.attempt', {
              current: currentAttempt(state),
              max: state.maxCallAttempts,
            })}
          </span>
        </div>
        {outcome === 'no_answer' && !limit && (
          <div className="flex flex-wrap gap-2">
            <label className="flex cursor-pointer items-start gap-2.5 rounded-[10px] border border-brand-200 bg-card px-3 py-2.5 text-[13px] leading-[1.45] font-semibold text-navy-900 has-checked:border-brand-500 has-checked:bg-brand-50 has-focus-visible:shadow-[var(--focus-ring)]">
              {/* The prototype checkbox takes 22 px (app-new.css 11360 under Pico). */}
              <span className="relative me-1.5 mt-0.5 grid size-4 flex-none place-items-center">
                <input
                  type="checkbox"
                  checked={messageLeft}
                  disabled={busy}
                  onChange={(event) => {
                    onMessageLeft(event.target.checked);
                  }}
                  className="peer size-4 cursor-pointer appearance-none rounded-[5px] border border-[var(--pv-rq-check-border)] bg-card shadow-[var(--shadow-xs)] checked:border-[var(--pv-rq-check-on)] checked:bg-[var(--pv-rq-check-on)] focus-visible:outline-none disabled:cursor-not-allowed"
                />
                <Check
                  aria-hidden="true"
                  strokeWidth={3}
                  className="pointer-events-none absolute hidden size-[11px] text-text-inverse peer-checked:block"
                />
              </span>
              <span>{message(callBackBy)}</span>
            </label>
            <textarea
              value={note}
              maxLength={CALL_NOTE_MAX}
              rows={2}
              disabled={busy}
              aria-label={t('claimFile.reflection.call.note')}
              placeholder={t('claimFile.reflection.call.note')}
              onChange={(event) => {
                onNote(event.target.value);
              }}
              className="min-h-[60px] w-full basis-full resize-y rounded-[10px] border border-cf-slate-300 bg-card px-3 py-2 text-[13px] leading-[1.45] text-text placeholder:text-muted focus:border-[var(--pv-rq-call-focus)] focus:shadow-[var(--pv-rq-call-focus-ring)] focus:outline-none"
            />
          </div>
        )}
        {missed.length > 0 && (
          <ul
            aria-label={t('claimFile.reflection.call.attempts')}
            className="m-0 grid list-none p-0"
          >
            {missed.map((attempt, index) => (
              <li
                key={attempt.at}
                className="grid grid-cols-[16px_minmax(0,1fr)_auto] items-center gap-2 border-b border-dashed border-cf-blue-100 py-[5px] text-xs leading-[1.5] text-cf-slate-700 last:border-b-0"
              >
                <PhoneMissed
                  aria-hidden="true"
                  className="size-3.5 text-[var(--pv-rq-call-missed)]"
                />
                <span className="min-w-0">
                  <strong className="font-bold text-cf-slate-900">
                    {t('claimFile.reflection.call.missed', { n: index + 1 })}
                  </strong>{' '}
                  <em className="text-cf-slate-500 not-italic">
                    {[attempt.messageLeft ? message(windowEnd) : null, attempt.note]
                      .filter(Boolean)
                      .join(' ')}
                  </em>
                </span>
                <time
                  dateTime={attempt.at}
                  className="text-[11px] whitespace-nowrap text-cf-slate-400"
                >
                  {formatDateTime(attempt.at)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
