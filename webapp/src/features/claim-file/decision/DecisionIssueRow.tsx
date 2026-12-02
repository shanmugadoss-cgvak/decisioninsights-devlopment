import { ChevronDown, ChevronUp, Info, Pencil, Sparkles } from 'lucide-react';
import { forwardRef, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, type AppError } from '@/api';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Skeleton } from '@/components/feedback/Skeleton';
import type {
  DecisionDraft,
  Issue,
  IssueDraft,
  IssueDraftEdit,
  OverrideDecision,
} from '@/types/models';
import { cn } from '@/utils/cn';
import { ISSUE_ACCENT, OTHER_ACCENT } from '../eligibility/IssueCard';
import { subIssueRule } from '../eligibility/issueRules';
import {
  useIssueAutosave,
  useReasoningAction,
  useSubmitIssue,
  type AutosaveStatus,
} from '../hooks/useDecision';
import { AcceptCard, type ValueTone } from './AcceptCard';
import { AiReasoningPopover } from './AiReasoningPopover';
import { aiValues, editOf, issueChoice, joinSteps, toggleAccept } from './decisionRules';
import { DeterminationText } from './DeterminationText';
import { AiReasoning, YourReasoning } from './ReasoningPanel';
import { SubmitIssueBar } from './SubmitIssueBar';

const pill =
  'inline-flex items-center justify-center rounded-pill border whitespace-nowrap leading-[1.5]';

/** Row status (app-new.css 9591–9594, 10378). */
const STATUS_TONES = {
  pending: 'border-dashed border-cf-slate-300 bg-cf-slate-50 text-cf-slate-500',
  allowed: 'border-[var(--pv-dec-status-allow-line)] bg-cf-green-100 text-cf-green-700',
  denied: 'border-cf-red-300 bg-cf-red-100 text-cf-red-700',
  cleared: 'border-cf-slate-300 bg-cf-slate-200 text-cf-slate-700',
} as const;

const DECISIONS: readonly OverrideDecision[] = ['allow', 'deny', 'clear'];

/**
 * One issue of the Decision section (docs/03 §10; DI-FR-DC-01 … -18; prototype
 * claim-file-process-new.html 722–818, prototype-new.js 3525–3873). The row shows the AI sub
 * type, recommendation, AI Reasoning badge and status; Show More opens the decision: the
 * Accept cards, the reasoning, the determination text and Submit. Edits stay here (also while
 * the issue is closed) and are autosaved; a submitted issue shows the server's copy, locked.
 */
export const DecisionIssueRow = forwardRef<
  HTMLButtonElement,
  {
    readonly claimId: string;
    readonly issue: Issue;
    readonly draft: IssueDraft | undefined;
    readonly draftError: AppError | null;
    readonly onRetryDraft: () => void;
    readonly locked: boolean;
    readonly open: boolean;
    readonly onToggle: () => void;
    readonly onSubmitted: (issue: Issue, draft: DecisionDraft) => void;
    readonly onConflict: () => void;
    readonly onFailed: () => void;
  }
>(function DecisionIssueRow(
  {
    claimId,
    issue,
    draft,
    draftError,
    onRetryDraft,
    locked,
    open,
    onToggle,
    onSubmitted,
    onConflict,
    onFailed,
  },
  rowRef,
) {
  const { t } = useTranslation();
  const bodyId = useId();
  const describedBy = useId();
  const [focused, setFocused] = useState(false);
  const accent = ISSUE_ACCENT[issue.area] ?? OTHER_ACCENT;
  const Icon = accent.icon;
  const view = subIssueRule(issue);
  const rowSubtype = view.subtype.kind === 'subtype' ? view.subtype.label : null;
  const rowDecision = rowSubtype !== null && !view.insufficientBasis ? view.decision : null;
  const ai = aiValues(issue);

  // The adjudicator's edits, started from the server's draft once it arrives.
  const [edit, setEdit] = useState<IssueDraftEdit | null>(draft ? editOf(draft) : null);
  if (edit === null && draft) setEdit(editOf(draft));

  const callbacks = { onConflict, onFailed };
  const autosave = useIssueAutosave(claimId, issue.area, callbacks);
  const submit = useSubmitIssue(claimId, issue.area, callbacks);
  const addReasoning = useReasoningAction(
    claimId,
    (text: string) => api.claims.addReasoning(claimId, issue.area, text),
    callbacks,
  );
  const acceptReasoning = useReasoningAction(
    claimId,
    () => api.claims.acceptReasoning(claimId, issue.area),
    callbacks,
  );

  const submittedAt = draft?.submittedAt ?? null;
  const submitted = submittedAt !== null;
  const status = draft?.outcome ?? (issue.decision === 'pending' ? 'pending' : issue.decision);
  // A submitted issue shows what the server recorded.
  const shown = submitted && draft ? editOf(draft) : edit;
  const disabled = locked || submitted || shown === null;

  const change = (next: IssueDraftEdit) => {
    setEdit(next);
    autosave.schedule(next);
  };

  const subtypeSelect = useRef<HTMLSelectElement>(null);
  const decisionSelect = useRef<HTMLSelectElement>(null);

  const statusText = t(`claimFile.decision.status.${status}`);
  const description = [
    rowSubtype !== null && t('claimFile.decision.rowSubtype', { subtype: rowSubtype }),
    rowDecision !== null &&
      t('claimFile.decision.rowRecommendation', {
        decision: t(`claimFile.eligibility.${rowDecision}`),
      }),
    t('claimFile.decision.rowStatus', { status: statusText }),
    t('claimFile.decision.rowReasoning', { text: issue.conclusion.reason }),
  ]
    .filter(Boolean)
    .join(' ');

  let body = null;
  if (open) {
    if (!draft && draftError) {
      body = <ErrorState error={draftError} onRetry={onRetryDraft} />;
    } else if (!draft || !shown) {
      body = (
        <div aria-busy="true" className="grid gap-3">
          <span className="sr-only">{t('common.loading')}</span>
          <Skeleton className="h-[52px] w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      );
    } else {
      const choice = issueChoice(ai, shown);
      const missingText =
        choice.missing.length === 0
          ? null
          : t('claimFile.decision.issue.missing', {
              steps: joinSteps(
                choice.missing.map((step) => t(`claimFile.decision.issue.steps.${step}`)),
                t('claimFile.decision.issue.and'),
              ),
            });
      const subtypeTone: ValueTone = ai.subtype === null ? 'none' : 'subtype';
      const decisionTone: ValueTone =
        ai.decision === 'allow' || ai.decision === 'deny' ? ai.decision : 'none';
      const aiSubtypeText = ai.subtype ?? t('claimFile.decision.issue.noIssue');
      const aiDecisionText =
        ai.decision === null
          ? t('claimFile.decision.issue.noRecommendation')
          : ai.decision === 'clear'
            ? t('claimFile.decision.issue.noIssueFound')
            : t(`claimFile.decision.issue.decisions.${ai.decision}`);
      const [helpBefore = '', helpAfter = ''] = t('claimFile.decision.issue.help', {
        icon: '\u0000',
      }).split('\u0000');

      body = (
        <>
          {!submitted && (
            <p className="mt-[5px] mb-0 flex items-center gap-1.5 text-[11px] leading-[1.5] text-text-soft [&>svg]:size-[13px] [&>svg]:flex-none [&>svg]:text-brand-600">
              <Info aria-hidden="true" />
              <span>
                {helpBefore}
                <Pencil
                  aria-label="✎"
                  role="img"
                  className="mx-px inline-block size-3 align-[-2px] text-brand-700"
                />
                {helpAfter}
              </span>
              <SaveStatus status={autosave.status} onRetry={() => void autosave.retry()} />
            </p>
          )}
          <div className="mb-3 flex flex-wrap items-stretch justify-start gap-3 border-b border-dashed border-cf-slate-200 pb-3">
            <AcceptCard
              ref={subtypeSelect}
              title={t('claimFile.decision.issue.acceptSubtype')}
              aiValue={aiSubtypeText}
              tone={subtypeTone}
              checked={shown.acceptSubtype}
              disabled={disabled}
              showChange={!submitted}
              changeLabel={t('claimFile.decision.issue.changeSubtype', { value: aiSubtypeText })}
              changeTip={t('claimFile.decision.issue.changeSubtypeTip')}
              selectLabel={t('claimFile.decision.issue.newSubtype')}
              placeholder={t('claimFile.decision.issue.chooseSubtype')}
              options={draft.subtypeOptions
                .filter((option) => option.label !== ai.subtype)
                .map((option) => ({ value: String(option.code), label: option.label }))}
              value={shown.subtype ? String(shown.subtype.code) : ''}
              onCheckedChange={(checked) => {
                change(toggleAccept(shown, ai, 'subtype', checked));
              }}
              onChange={() => {
                change(toggleAccept(shown, ai, 'subtype', false));
                window.setTimeout(() => subtypeSelect.current?.focus(), 0);
              }}
              onValueChange={(value) => {
                const option = draft.subtypeOptions.find((item) => String(item.code) === value);
                change({ ...shown, subtype: option ?? null });
              }}
            />
            <AcceptCard
              ref={decisionSelect}
              title={t('claimFile.decision.issue.acceptDecision')}
              aiValue={aiDecisionText}
              tone={decisionTone}
              checked={shown.acceptDecision}
              disabled={disabled}
              showChange={!submitted}
              changeLabel={t('claimFile.decision.issue.changeDecision', { value: aiDecisionText })}
              changeTip={t('claimFile.decision.issue.changeDecisionTip')}
              selectLabel={t('claimFile.decision.issue.newDecision')}
              placeholder={t('claimFile.decision.issue.chooseDecision')}
              options={DECISIONS.map((value) => ({
                value,
                label: t(`claimFile.decision.issue.decisions.${value}`),
              }))}
              value={shown.decision ?? ''}
              onCheckedChange={(checked) => {
                change(toggleAccept(shown, ai, 'decision', checked));
              }}
              onChange={() => {
                change(toggleAccept(shown, ai, 'decision', false));
                window.setTimeout(() => decisionSelect.current?.focus(), 0);
              }}
              onValueChange={(value) => {
                const picked = DECISIONS.find((item) => item === value) ?? null;
                change({ ...shown, decision: picked });
              }}
            />
          </div>
          {choice.override ? (
            <YourReasoning
              issueLabel={issue.label}
              value={shown.yourReasoning}
              readOnly={disabled}
              onChange={(value) => {
                change({ ...shown, yourReasoning: value });
              }}
            />
          ) : (
            <AiReasoning
              text={issue.conclusion.reason}
              iconColour={accent.iconColour}
              additions={draft.reasoningAdditions}
              accepted={draft.reasoningAccepted}
              disabled={disabled}
              busy={addReasoning.isPending || acceptReasoning.isPending}
              onAccept={() => {
                acceptReasoning.mutate(undefined);
              }}
              onAdd={(text) =>
                addReasoning.mutateAsync(text).then(
                  () => true,
                  () => false,
                )
              }
            />
          )}
          <DeterminationText
            issueLabel={issue.label}
            value={shown.determinationText}
            aiText={draft.aiDeterminationText}
            readOnly={disabled}
            onChange={(value) => {
              change({ ...shown, determinationText: value });
            }}
          />
          <SubmitIssueBar
            issueName={issue.shortLabel}
            choice={choice}
            missingText={missingText}
            locked={locked}
            lockText={t('claimFile.decision.locked')}
            submitted={
              submittedAt !== null && draft.outcome !== null
                ? { outcome: draft.outcome, override: draft.override, at: submittedAt }
                : null
            }
            busy={submit.isPending}
            onSubmit={() => {
              const current = shown;
              submit.mutate(
                { flush: autosave.flush, edit: current },
                {
                  onSuccess: (saved) => {
                    if (saved) onSubmitted(issue, saved);
                  },
                },
              );
            }}
          />
        </>
      );
    }
  }

  return (
    <article
      aria-label={issue.label}
      className="mb-2.5 overflow-hidden rounded-md border border-cf-slate-200 bg-card shadow-[var(--pv-el-card-shadow)] [&+article]:mt-3.5"
    >
      <button
        ref={rowRef}
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        aria-describedby={describedBy}
        onClick={onToggle}
        onFocus={(event) => {
          // Keyboard focus only (not a mouse click) shows the AI reasoning.
          let keyboard = false;
          try {
            keyboard = event.currentTarget.matches(':focus-visible');
          } catch {
            keyboard = false;
          }
          setFocused(keyboard);
        }}
        onBlur={() => {
          setFocused(false);
        }}
        className={cn(
          'grid min-h-[42px] w-full cursor-pointer grid-cols-[minmax(0,1fr)_78px_auto] items-center gap-3 rounded-t-md border-0 border-l-4 px-3 text-left focus-visible:shadow-[inset_var(--focus-ring)] focus-visible:outline-none',
          accent.row,
          open && 'border-b border-b-cf-slate-200',
        )}
      >
        {/* The {' '} between items only separates the words of the button's name. */}
        <span className="grid min-w-0 grid-cols-[17px_92px_112px_50px_minmax(0,max-content)] items-center gap-x-1.5 gap-y-[9px]">
          <Icon aria-hidden="true" className={cn('size-[17px]', accent.iconColour)} />
          <strong className="truncate text-sm leading-[1.5] font-bold text-text">
            {issue.shortLabel}
          </strong>{' '}
          <span
            className={cn(
              pill,
              'max-w-full min-w-0 justify-self-start px-2 py-1 shadow-[var(--pv-dec-combo-shadow)]',
              rowSubtype !== null
                ? 'border-cf-slate-200 bg-card'
                : 'border-dashed border-cf-slate-200 bg-cf-slate-50',
            )}
          >
            <b
              className={cn(
                'truncate text-[11px] leading-[1.5]',
                rowSubtype !== null
                  ? 'font-extrabold text-cf-blue-800'
                  : 'font-bold text-cf-slate-500',
              )}
            >
              {rowSubtype ?? t('claimFile.eligibility.noIssue')}
            </b>
          </span>{' '}
          <span
            aria-hidden={rowDecision === null || undefined}
            className={cn(
              pill,
              'justify-self-start border-line-soft px-2 py-1 text-[10px] font-bold',
              rowDecision === 'deny'
                ? 'bg-cf-red-50 text-cf-red-800'
                : rowDecision === 'allow'
                  ? 'bg-green-bg text-green-strong'
                  : 'invisible bg-cf-slate-50 text-cf-slate-500',
            )}
          >
            {rowDecision === null
              ? t('claimFile.eligibility.noIssue')
              : t(`claimFile.eligibility.${rowDecision}`)}
          </span>{' '}
          <AiReasoningPopover text={issue.conclusion.reason} forceOpen={focused}>
            <span
              className={cn(
                pill,
                'cursor-help gap-1 justify-self-start border-brand-200 bg-brand-50 px-[9px] py-0.5 text-[10.5px] font-bold text-brand-700 hover:border-brand-300 hover:bg-brand-100',
              )}
            >
              <Sparkles aria-hidden="true" className={cn('size-[17px]', accent.iconColour)} />
              <span>{t('claimFile.decision.aiReasoning')}</span>
            </span>
          </AiReasoningPopover>
        </span>{' '}
        <span
          className={cn(
            pill,
            'min-w-[78px] px-2.5 py-1 text-[10.5px] font-extrabold',
            STATUS_TONES[status],
          )}
        >
          {statusText}
        </span>{' '}
        <span
          className={cn(
            'inline-flex items-center gap-[5px] rounded-pill border border-cf-slate-300 bg-card px-[11px] py-[5px] text-[11px] leading-none font-bold whitespace-nowrap text-cf-blue-800 shadow-[var(--pv-el-toggle-shadow)] [&_svg]:size-3.5',
            open && 'border-cf-blue-300 bg-cf-blue-50 text-cf-blue-700',
          )}
        >
          <span>
            {t(open ? 'claimFile.eligibility.showLess' : 'claimFile.eligibility.showMore')}
          </span>
          {open ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
        </span>
      </button>
      {/* Outside the button, so it is read once as the row's description. */}
      <span id={describedBy} hidden>
        {description}
      </span>
      <div id={bodyId} hidden={!open} className="border-t border-line-soft bg-card">
        {open && (
          <div className="max-h-[560px] overflow-y-auto px-[18px] pt-3.5 pb-[18px]">{body}</div>
        )}
      </div>
    </article>
  );
});

/** "Saving…" / "Saved" / "Not saved. Retry" after an edit (DI-FR-DC-18). */
function SaveStatus({
  status,
  onRetry,
}: {
  readonly status: AutosaveStatus;
  readonly onRetry: () => void;
}) {
  const { t } = useTranslation();
  return (
    <span
      role="status"
      aria-live="polite"
      className="ml-auto flex-none text-[11px] font-semibold text-muted"
    >
      {status === 'saving' && t('claimFile.decision.issue.saving')}
      {status === 'saved' && t('claimFile.decision.issue.saved')}
      {status === 'error' && (
        <span className="text-cf-red-700">
          {t('claimFile.decision.issue.saveFailed')}{' '}
          <button
            type="button"
            onClick={onRetry}
            className="cursor-pointer border-0 bg-transparent p-0 font-bold text-brand-700 underline focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none"
          >
            {t('claimFile.decision.issue.retry')}
          </button>
        </span>
      )}
    </span>
  );
}
