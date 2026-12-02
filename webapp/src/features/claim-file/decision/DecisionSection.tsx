import { Gavel, MessagesSquare } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppError } from '@/api';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Skeleton } from '@/components/feedback/Skeleton';
import { HoverTip } from '@/components/ui/HoverTip';
import type { DecisionDraft, Flag, Issue, ReflectionState } from '@/types/models';
import { cn } from '@/utils/cn';
import { useCompleteDecision, useDecisionDraft } from '../hooks/useDecision';
import { useMarkResponsesViewed } from '../hooks/useReflection';
import type { LocalNotice } from '../noticeMessages';
import { SectionCard } from '../layout/SectionCard';
import { ReflectionCard, RQ_CARD_ID, type Notify } from '../reflection/ReflectionCard';
import { ResponsesCard } from '../reflection/ResponsesCard';
import {
  decisionLock,
  hasAnswers,
  isNewResponse,
  showsReflectionCard,
} from '../reflection/reflectionRules';
import { DecisionFooter } from './DecisionFooter';
import { DecisionIssueRow } from './DecisionIssueRow';
import { completeCheck, completedOutcomes, issuesLeft, openHighFlags } from './decisionRules';

export const DECISION_ID = 'decision';

/** How long the green "Decision completed" message stays (prototype-new.js 1797). */
export const COMPLETED_NOTICE_MS = 12000;

/** Answers can be shown again from the header once the step is resolved with answers (docs/03 §9.5). */
export function canViewResponses(state: ReflectionState | undefined): boolean {
  return (
    state !== undefined &&
    (state.status === 'received' || state.status === 'handled') &&
    hasAnswers(state)
  );
}

/**
 * Decision (docs/03 §2.5, §9, §10; prototype claim-file-process-new.html 613–830): the
 * Reflection Questions step, then the issue rows, Adjudicator Notes and Complete, locked until
 * the step is resolved. M9 builds the step, M10a the per-issue decision, M10b Notes and
 * Complete. Once completed (`readOnly`), every control is unavailable ("Decision submitted"),
 * and the rows can still be opened and read.
 * Opens collapsed, as in the prototype (prototype-new.js 3917–3921).
 */
export function DecisionSection({
  claimId,
  issues,
  reflection,
  reflectionError,
  onRetryReflection,
  expanded,
  onExpandedChange,
  revealCount,
  onNotify,
  onLocalNotice,
  readOnly,
  flags,
}: {
  readonly claimId: string;
  readonly issues: readonly Issue[] | undefined;
  readonly reflection: ReflectionState | undefined;
  readonly reflectionError: AppError | null;
  readonly onRetryReflection: () => void;
  readonly expanded: boolean;
  readonly onExpandedChange: (expanded: boolean) => void;
  /** Raised by the rail's Review link: scroll to the step. */
  readonly revealCount: number;
  readonly onNotify: Notify;
  /** The Submit and Complete messages for the notice centre. */
  readonly onLocalNotice: (notice: LocalNotice) => void;
  /** The claim is completed (DI-FR-CP-07): nothing can be changed. */
  readonly readOnly: boolean;
  /** The claim's flags: open High ones add a warning to the confirmation (DI-FR-CP-08). */
  readonly flags: readonly Flag[] | undefined;
}) {
  const { t } = useTranslation();
  const tipId = useId();
  const [responsesOpen, setResponsesOpen] = useState(false);
  const [note, setNote] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const markViewed = useMarkResponsesViewed(claimId);
  const decision = useDecisionDraft(claimId);
  const [openIssues, setOpenIssues] = useState<ReadonlySet<string>>(() => new Set());
  const rowRefs = useRef(new Map<string, HTMLButtonElement>());
  /** Each Complete press that is turned back gets a new message (one closed earlier comes back). */
  const blockCount = useRef(0);

  const onConflict = () => {
    onNotify({ text: t('claimFile.decision.errors.conflict'), tone: 'error' });
  };
  const onFailed = () => {
    onNotify({ text: t('claimFile.decision.errors.failed'), tone: 'error' });
  };
  const onSubmitted = (issue: Issue, draft: DecisionDraft) => {
    const saved = draft.issues.find((item) => item.area === issue.area);
    const left = issuesLeft(draft);
    const text = [
      t('claimFile.decision.notices.saved', {
        issue: issue.label,
        outcome: saved?.outcome ? t(`claimFile.decision.status.${saved.outcome}`) : '',
        override: saved?.override ? t('claimFile.decision.issue.override') : '',
      }),
      left === 0
        ? t('claimFile.decision.notices.allDecided')
        : t('claimFile.decision.notices.left', { count: left }),
    ].join(' ');
    onLocalNotice({
      id: `${issue.area}:${saved?.submittedAt ?? ''}`,
      tone: left === 0 ? 'warning' : 'success',
      text,
    });
    setOpenIssues((previous) => {
      const next = new Set(previous);
      next.delete(issue.area);
      return next;
    });
    rowRefs.current.get(issue.area)?.focus();
  };
  /** Opens an issue (if closed), scrolls to it and focuses its row button. */
  const showIssue = (issue: Issue) => {
    setOpenIssues((previous) => new Set(previous).add(issue.area));
    const row = rowRefs.current.get(issue.area);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
    row?.focus({ preventScroll: true });
  };
  /** The amber "still pending" message, and the first pending issue opens (DI-FR-CP-03, -04). */
  const blockComplete = (draft: DecisionDraft) => {
    if (!issues) return false;
    const check = completeCheck(issues, draft);
    if (check.kind === 'ready') return false;
    const first = check.kind === 'none' ? check.first : check.issues[0];
    const text =
      check.kind === 'none'
        ? t('claimFile.decision.completeNotices.none')
        : t('claimFile.decision.completeNotices.pending', {
            count: check.issues.length,
            issues: check.issues.map((issue) => issue.shortLabel).join(', '),
          });
    onLocalNotice({ id: `complete:${String((blockCount.current += 1))}`, tone: 'warning', text });
    if (first) showIssue(first);
    return true;
  };
  const complete = useCompleteDecision(claimId, {
    onConflict,
    onFailed,
    onIncomplete: () => {
      void decision.refetch().then(({ data }) => {
        if (data) blockComplete(data);
      });
    },
  });
  const { locked: reflectionLocked } = decisionLock(reflection);
  const completed = readOnly || complete.isSuccess;
  const locked = reflectionLocked || completed;
  const viewable = canViewResponses(reflection);
  const showResponses = viewable && responsesOpen;
  const isNew = reflection !== undefined && isNewResponse(reflection);

  useEffect(() => {
    if (revealCount === 0) return;
    const target =
      document.getElementById(RQ_CARD_ID) ?? document.getElementById(`${DECISION_ID}-title`);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    if (target?.id === RQ_CARD_ID) target.focus({ preventScroll: true });
  }, [revealCount]);

  const button = viewable && (
    <button
      type="button"
      aria-expanded={showResponses}
      aria-controls={RQ_CARD_ID}
      aria-label={isNew ? t('claimFile.decision.newLabel') : undefined}
      aria-describedby={isNew ? tipId : undefined}
      onClick={() => {
        const opening = !showResponses;
        if (opening && !expanded) onExpandedChange(true);
        setResponsesOpen(opening);
        if (opening && isNew) markViewed.mutate(undefined);
      }}
      className={cn(
        'inline-flex min-h-7 cursor-pointer items-center justify-center gap-1.5 rounded-pill border border-cf-slate-200 bg-card px-[11px] py-[5px] text-[11px] leading-none font-bold text-cf-blue-800 shadow-[var(--pv-cf-shadow-pill)] hover:border-cf-blue-300 hover:bg-cf-blue-50 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-3.5',
        isNew &&
          'animate-[response-pulse_1.8s_ease-out_infinite] border-green bg-green-bg text-green-strong hover:border-green hover:bg-green-bg motion-reduce:animate-none motion-reduce:shadow-[var(--pv-dec-new-ring)]',
      )}
    >
      <MessagesSquare aria-hidden="true" />
      <span>
        {t(showResponses ? 'claimFile.decision.hideResponses' : 'claimFile.decision.viewResponses')}
      </span>
      {isNew && (
        <span
          aria-hidden="true"
          className="rounded-pill bg-green-strong px-2 py-0.5 text-[10px] tracking-[0.06em] text-text-inverse uppercase"
        >
          {t('claimFile.decision.newTag')}
        </span>
      )}
    </button>
  );
  // While NEW: the tooltip on hover and keyboard focus, and the same text for screen readers.
  const viewButton = button && (
    <>
      <HoverTip text={t('claimFile.decision.newTip')} openOnFocus disabled={!isNew}>
        {button}
      </HoverTip>
      {isNew && (
        <span id={tipId} hidden>
          {t('claimFile.decision.newTip')}
        </span>
      )}
    </>
  );

  let step = null;
  if (!reflection && reflectionError) {
    step = (
      <div className="mx-3 mb-3 rounded-[14px] border border-cf-blue-200 bg-card">
        <ErrorState error={reflectionError} onRetry={onRetryReflection} />
      </div>
    );
  } else if (!reflection) {
    step = (
      <div
        aria-busy="true"
        className="mx-3 mb-3 grid gap-3 rounded-[14px] border border-cf-blue-200 bg-[image:var(--pv-rq-card-bg)] p-3"
      >
        <span className="sr-only">{t('common.loading')}</span>
        <Skeleton className="h-5 w-56" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    );
  } else if (showsReflectionCard(reflection)) {
    step = (
      <ReflectionCard
        claimId={claimId}
        state={reflection}
        revealCount={revealCount}
        onNotify={onNotify}
      />
    );
  } else if (showResponses) {
    step = <ResponsesCard state={reflection} />;
  }

  return (
    <SectionCard
      id={DECISION_ID}
      className="mt-3"
      icon={Gavel}
      iconBackground="var(--pv-cf-overview-icon)"
      title={t('claimFile.decision.title')}
      subtitle={t('claimFile.decision.subtitle')}
      persistentActions={viewButton}
      expanded={expanded}
      onToggle={() => {
        onExpandedChange(!expanded);
      }}
      headerClassName="min-h-[68px]"
    >
      <div className="pt-1.5">
        {step}
        {/* Faded on purpose while locked, as in the prototype (contrast finding, docs/03 §17.3);
            not once completed (screenshot 26a). */}
        <div
          className={cn('flex flex-col bg-card p-3', locked && !completed && 'opacity-55')}
          data-locked-fade={(locked && !completed) || undefined}
        >
          {issues ? (
            issues.map((issue) => (
              <DecisionIssueRow
                key={issue.area}
                ref={(node) => {
                  if (node) rowRefs.current.set(issue.area, node);
                  else rowRefs.current.delete(issue.area);
                }}
                claimId={claimId}
                issue={issue}
                draft={decision.data?.issues.find((item) => item.area === issue.area)}
                draftError={decision.error}
                onRetryDraft={() => void decision.refetch()}
                locked={locked}
                open={openIssues.has(issue.area)}
                onToggle={() => {
                  setOpenIssues((previous) => {
                    const next = new Set(previous);
                    if (next.has(issue.area)) next.delete(issue.area);
                    else next.add(issue.area);
                    return next;
                  });
                }}
                onSubmitted={onSubmitted}
                onConflict={onConflict}
                onFailed={onFailed}
              />
            ))
          ) : (
            <div aria-busy="true" className="grid gap-6">
              <span className="sr-only">{t('common.loading')}</span>
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} className="h-[44px] rounded-md" />
              ))}
            </div>
          )}
        </div>
        <DecisionFooter
          locked={reflectionLocked}
          completed={completed}
          note={note}
          onNoteChange={setNote}
          confirmOpen={confirmOpen}
          onConfirmOpenChange={setConfirmOpen}
          highFlags={openHighFlags(flags)}
          onComplete={() => {
            if (!decision.data || complete.isPending) return;
            if (!blockComplete(decision.data)) setConfirmOpen(true);
          }}
          onConfirm={() => {
            setConfirmOpen(false);
            // One determination however often Confirm is pressed (N15).
            if (complete.isPending || complete.isSuccess) return;
            const sent = note;
            complete.mutate(
              { note: sent },
              {
                onSuccess: () => {
                  const draft = decision.data;
                  const outcomes =
                    issues && draft
                      ? completedOutcomes(issues, draft)
                          .map((item) =>
                            t('claimFile.decision.completeNotices.outcome', {
                              issue: item.name,
                              outcome: item.outcome
                                ? t(`claimFile.decision.status.${item.outcome}`)
                                : '',
                              override: item.override ? t('claimFile.decision.issue.override') : '',
                            }),
                          )
                          .join(' · ')
                      : '';
                  onLocalNotice({
                    id: 'completed',
                    tone: 'success',
                    ms: COMPLETED_NOTICE_MS,
                    text: t(
                      sent.trim() === ''
                        ? 'claimFile.decision.completeNotices.completed'
                        : 'claimFile.decision.completeNotices.completedWithNote',
                      { outcomes },
                    ),
                  });
                  setNote('');
                },
              },
            );
          }}
        />
      </div>
    </SectionCard>
  );
}
