import {
  CircleCheck,
  MessageSquarePlus,
  Save,
  Sparkles,
  ThumbsUp,
  UserRound,
  UserRoundPen,
} from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { buttonClasses } from '@/components/ui/Button';
import { ConfirmPopover } from '@/components/ui/ConfirmPopover';
import { ADDED_REASONING_MAX, YOUR_REASONING_MAX } from '@/types/api/claims';
import type { ReasoningAddition } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatDateTime } from '@/utils/format';

const heading =
  'm-0 mb-2 inline-flex items-center gap-1.5 text-[11px] leading-[1.2] font-bold tracking-[0.08em] text-text-soft uppercase [&_svg]:size-[13px]';
const responseButton =
  'inline-flex min-h-7 flex-none cursor-pointer items-center justify-center gap-1.5 rounded-pill border border-[color:var(--pv-dec-btn-line)] bg-card px-2.5 text-[10px] leading-[1.5] font-bold text-[color:var(--pv-dec-btn-text)] shadow-[var(--pv-dec-btn-shadow)] transition-all duration-150 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none disabled:cursor-not-allowed [&_svg]:size-3';
const textBox =
  'block w-full resize-y rounded-[10px] border border-cf-slate-300 bg-card px-3 py-[11px] text-[13px] leading-[1.6] text-cf-slate-700 focus:border-brand-500 focus:shadow-[var(--pv-dec-select-focus)] focus:outline-none read-only:cursor-not-allowed read-only:opacity-50';

/**
 * AI REASONING (DI-FR-DC-09 … -11; prototype claim-file-process-new.html 728–744,
 * prototype-new.js 3807–3862, app-new.css 9986–10012): the AI text and each addition (name and
 * time, read-only), then Accept Reasoning (final) and Add to Reasoning, which opens Additional
 * Reasoning. Saving asks first; additions are never copied into the determination text.
 */
export function AiReasoning({
  text,
  iconColour,
  additions,
  accepted,
  disabled,
  busy,
  onAccept,
  onAdd,
}: {
  readonly text: string;
  readonly iconColour: string;
  readonly additions: readonly ReasoningAddition[];
  readonly accepted: boolean;
  /** Locked or submitted: nothing can be done. */
  readonly disabled: boolean;
  readonly busy: boolean;
  readonly onAccept: () => void;
  /** Resolves true once saved, so the form can close. */
  readonly onAdd: (text: string) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const formId = useId();
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [confirm, setConfirm] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const addUnavailable = disabled || accepted;

  const askToSave = () => {
    if (draft.trim() === '') {
      textRef.current?.focus();
      return;
    }
    setConfirm(true);
  };

  return (
    <>
      <div className="mb-2.5">
        <div className="mb-1.5 flex flex-wrap items-center gap-2">
          <h4 className={heading}>
            <Sparkles aria-hidden="true" className={iconColour} />
            {t('claimFile.decision.issue.aiReasoning')}
          </h4>
        </div>
        <div className="overflow-hidden rounded-[12px] border border-cf-slate-200 bg-card shadow-[var(--pv-dec-list-shadow)]">
          <div className="grid gap-1.5 border-b border-dashed border-cf-slate-200 px-4 py-3 last:border-b-0">
            <p className="m-0 text-[13px] leading-[1.65] whitespace-pre-wrap text-cf-slate-700">
              {text}
            </p>
          </div>
          {additions.map((addition) => (
            <div
              key={addition.id}
              className="grid gap-1.5 border-b border-dashed border-cf-slate-200 px-4 py-3 last:border-b-0"
            >
              <span className="inline-flex items-center gap-1 justify-self-start rounded-pill border border-cf-slate-200 bg-cf-slate-50 px-2 py-px text-[10.5px] leading-[1.5] font-semibold text-cf-slate-600 [&_svg]:size-[11px]">
                <UserRound aria-hidden="true" />
                {t('claimFile.decision.issue.addedBy', {
                  name: addition.author,
                  when: formatDateTime(addition.at),
                })}
              </span>
              <p className="m-0 text-[13px] leading-[1.65] whitespace-pre-wrap text-cf-slate-700">
                {addition.text}
              </p>
            </div>
          ))}
        </div>
      </div>
      <div
        role="group"
        aria-label={t('claimFile.decision.issue.reasoningGroup')}
        className="mt-2.5 mb-5 flex flex-wrap gap-2"
      >
        <button
          type="button"
          aria-pressed={accepted}
          disabled={disabled || busy}
          onClick={() => {
            if (accepted) return;
            setFormOpen(false);
            onAccept();
          }}
          className={cn(
            responseButton,
            accepted
              ? 'cursor-default border-cf-green-600 bg-cf-green-600 text-text-inverse shadow-[var(--pv-dec-accept-on-shadow)]'
              : 'enabled:hover:-translate-y-px enabled:hover:border-[var(--pv-dec-status-allow-line)] enabled:hover:bg-[var(--pv-dec-accept-hover-bg)] enabled:hover:text-[var(--pv-dec-accept-hover-text)] enabled:hover:shadow-[var(--pv-dec-btn-hover-shadow)]',
            disabled && !accepted && 'opacity-50',
            disabled && accepted && 'opacity-50',
          )}
        >
          {accepted ? <CircleCheck aria-hidden="true" /> : <ThumbsUp aria-hidden="true" />}
          {t(
            accepted
              ? 'claimFile.decision.issue.reasoningAccepted'
              : 'claimFile.decision.issue.acceptReasoning',
          )}
        </button>
        <button
          type="button"
          aria-pressed={formOpen}
          aria-expanded={formOpen}
          aria-controls={formId}
          aria-disabled={addUnavailable || undefined}
          onClick={() => {
            if (addUnavailable) return;
            const opening = !formOpen;
            setFormOpen(opening);
            if (opening) {
              setDraft('');
              window.setTimeout(() => textRef.current?.focus(), 0);
            }
          }}
          className={cn(
            responseButton,
            formOpen
              ? 'border-[color:var(--pv-dec-add-on)] bg-[var(--pv-dec-add-on)] text-text-inverse shadow-[var(--pv-dec-add-on-shadow)]'
              : !addUnavailable &&
                  'hover:-translate-y-px hover:border-cf-blue-300 hover:bg-cf-blue-50 hover:text-[var(--pv-dec-add-hover-text)] hover:shadow-[var(--pv-dec-btn-hover-shadow)]',
            accepted && 'cursor-not-allowed opacity-45',
            disabled && !accepted && 'cursor-not-allowed opacity-50',
          )}
        >
          <MessageSquarePlus aria-hidden="true" />
          {t('claimFile.decision.issue.addReasoning')}
        </button>
      </div>
      {formOpen && !addUnavailable && (
        <div id={formId} className="mt-2.5 grid gap-1.5">
          <label
            htmlFor={`${formId}-text`}
            className="m-0 text-[10px] leading-[1.5] font-bold tracking-[0.06em] text-cf-slate-600 uppercase"
          >
            {t('claimFile.decision.issue.additionalReasoning')}
          </label>
          <textarea
            ref={textRef}
            id={`${formId}-text`}
            rows={3}
            maxLength={ADDED_REASONING_MAX}
            value={draft}
            placeholder={t('claimFile.decision.issue.additionalPlaceholder')}
            onChange={(event) => {
              setDraft(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                askToSave();
              }
            }}
            className={cn(textBox, 'mb-5')}
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
              }}
              className={cn(
                buttonClasses.base,
                buttonClasses.secondary,
                'h-[38px] min-h-[38px] gap-1.5 rounded-[10px] px-4 text-[13px]',
              )}
            >
              {t('claimFile.decision.issue.cancel')}
            </button>
            <ConfirmPopover
              open={confirm}
              onOpenChange={setConfirm}
              eyebrow={t('common.confirm.eyebrow')}
              icon={<MessageSquarePlus />}
              message={t('claimFile.decision.issue.saveReasoningConfirm')}
              onConfirm={() => {
                setConfirm(false);
                void onAdd(draft).then((saved) => {
                  if (saved) setFormOpen(false);
                });
              }}
            >
              <button
                type="button"
                aria-busy={busy || undefined}
                onClick={askToSave}
                className={cn(
                  buttonClasses.base,
                  buttonClasses.primary,
                  'h-[38px] min-h-[38px] gap-1.5 rounded-[10px] px-4 text-[13px] [&_svg]:size-3.5',
                )}
              >
                <Save aria-hidden="true" />
                {t('claimFile.decision.issue.saveReasoning')}
              </button>
            </ConfirmPopover>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * YOUR REASONING (DI-FR-DC-12; prototype-new.js 3626–3640, app-new.css 11617–11621, 11667):
 * replaces the AI reasoning while either box is unticked. Required, at most 2,000 characters;
 * the counter sits on the heading row so the layout matches the prototype.
 */
export function YourReasoning({
  issueLabel,
  value,
  readOnly,
  onChange,
}: {
  readonly issueLabel: string;
  readonly value: string;
  readonly readOnly: boolean;
  readonly onChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div className="mb-2.5">
      <div className="mb-1.5 flex flex-wrap items-center gap-2">
        <label
          htmlFor={id}
          className="inline-flex items-center gap-1.5 text-[10px] leading-[1.5] font-bold tracking-[0.06em] text-text-soft uppercase [&_svg]:size-[13px] [&_svg]:text-muted"
        >
          <UserRoundPen aria-hidden="true" />
          {t('claimFile.decision.issue.yourReasoning')}
        </label>
        <span
          id={`${id}-count`}
          className="ml-auto text-[10.5px] leading-[1.5] font-semibold text-muted"
        >
          {t('claimFile.decision.issue.count', {
            count: value.length,
            max: YOUR_REASONING_MAX,
          })}
        </span>
      </div>
      <div className="grid gap-1.5">
        <textarea
          id={id}
          rows={3}
          aria-label={t('claimFile.decision.issue.yourReasoningLabel', { issue: issueLabel })}
          required
          aria-required="true"
          aria-describedby={`${id}-count`}
          maxLength={YOUR_REASONING_MAX}
          readOnly={readOnly}
          value={value}
          placeholder={t('claimFile.decision.issue.yourReasoningPlaceholder')}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          className={cn(textBox, 'min-h-[78px]')}
        />
      </div>
    </div>
  );
}
