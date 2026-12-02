import { ArrowRight, Phone, PhoneMissed, Send, X } from 'lucide-react';
import { useId, useState, type ReactElement, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppError } from '@/api';
import { buttonClasses } from '@/components/ui/Button';
import { ConfirmPopover } from '@/components/ui/ConfirmPopover';
import { HoverTip } from '@/components/ui/HoverTip';
import type { ReflectionState } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatDateTime } from '@/utils/format';
import {
  useAddQuestion,
  useLogContactAttempt,
  useNow,
  useProceedWithout,
  useRemoveQuestion,
  useSaveCallAnswers,
  useSendQuestions,
} from '../hooks/useReflection';
import { CallRow, type CallOutcome } from './CallRow';
import { AddQuestionForm } from './AddQuestionForm';
import { QuestionList, RecordItem } from './QuestionList';
import {
  attemptLimitReached,
  callWindowOpen,
  formatTimeLeft,
  missedCalls,
  sentQuestions,
  spokenTimeLeft,
} from './reflectionRules';
import { RqCard, rqStatusLine } from './RqCard';

export const RQ_CARD_ID = 'decision-rq-card';

export type Notify = (message: {
  readonly text: string;
  readonly tone: 'success' | 'error';
}) => void;

const modeButton =
  'inline-flex h-8 cursor-pointer items-center gap-[7px] rounded-[8px] border border-cf-slate-300 bg-card px-[13px] text-[12.5px] leading-none font-semibold whitespace-nowrap text-cf-slate-700 shadow-[var(--pv-rq-mode-shadow)] hover:border-cf-slate-400 hover:bg-cf-slate-50 hover:text-cf-slate-900 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 aria-pressed:border-cf-blue-600 aria-pressed:bg-cf-blue-50 aria-pressed:text-cf-blue-900 aria-pressed:shadow-[var(--pv-rq-mode-active-ring)] [&_svg]:size-[15px] [&_svg]:text-cf-blue-600';
const footerButton = 'h-[38px] min-h-[38px] gap-1.5 px-4 text-[13px]';
const unavailable =
  'border-cf-slate-400 bg-cf-slate-400 text-text-inverse opacity-75 focus-visible:shadow-[var(--focus-ring)]';

/**
 * The Reflection Questions card in Decision while the step is open or awaiting a reply
 * (docs/03 §9.1–§9.4; DI-FR-RQ-01 … -17). What was entered in Send or Call (ticks, answers,
 * a typed question) lives only here until it is sent; added questions are saved at once.
 * The server owns the status, the deadline and the lock (docs/04 §7.3).
 */
export function ReflectionCard({
  claimId,
  state,
  revealCount,
  onNotify,
}: {
  readonly claimId: string;
  readonly state: ReflectionState;
  /** Raised by the rail's Review link: the card opens again if it was collapsed. */
  readonly revealCount: number;
  readonly onNotify: Notify;
}) {
  const { t } = useTranslation();
  const bodyId = useId();
  const [collapsed, setCollapsed] = useState(false);
  const [seenReveal, setSeenReveal] = useState(revealCount);
  if (seenReveal !== revealCount) {
    setSeenReveal(revealCount);
    setCollapsed(false);
  }

  const awaiting = state.status === 'sent' || state.status === 'deadline_expired';
  const aiCount = [...state.suggested, ...sentQuestions(state)].filter(
    (question) => question.origin === 'ai',
  ).length;

  const failure = {
    onFailed: (error: AppError) => {
      onNotify({
        text: t(
          error.kind === 'conflict'
            ? 'claimFile.reflection.conflict'
            : 'claimFile.reflection.failed',
        ),
        tone: 'error',
      });
    },
  };

  if (awaiting) {
    return (
      <AwaitingCard
        state={state}
        aiCount={aiCount}
        bodyId={bodyId}
        collapsed={collapsed}
        onToggleCollapsed={() => {
          setCollapsed((value) => !value);
        }}
      />
    );
  }
  return (
    <OpenCard
      claimId={claimId}
      state={state}
      aiCount={aiCount}
      bodyId={bodyId}
      collapsed={collapsed}
      setCollapsed={setCollapsed}
      onNotify={onNotify}
      failure={failure}
    />
  );
}

/**
 * Not yet reviewed: the preview, the three options, and the Send to Claimant and Call Claimant
 * workspaces (docs/03 §9.1–§9.3). Switching between Send and Call clears what was entered,
 * without asking; logged calls are records on the server and stay (DI-FR-RQ-04).
 */
function OpenCard({
  claimId,
  state,
  aiCount,
  bodyId,
  collapsed,
  setCollapsed,
  onNotify,
  failure,
}: {
  readonly claimId: string;
  readonly state: ReflectionState;
  readonly aiCount: number;
  readonly bodyId: string;
  readonly collapsed: boolean;
  readonly setCollapsed: (collapsed: boolean) => void;
  readonly onNotify: Notify;
  readonly failure: { readonly onFailed: (error: AppError) => void };
}) {
  const { t } = useTranslation();
  const hintId = useId();
  const [mode, setMode] = useState<'send' | 'call' | null>(null);
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const [added, setAdded] = useState<readonly string[]>([]);
  const [draft, setDraft] = useState('');
  const [outcome, setOutcome] = useState<CallOutcome | null>(null);
  const [answers, setAnswers] = useState<Readonly<Record<string, string>>>({});
  const [messageLeft, setMessageLeft] = useState(false);
  const [note, setNote] = useState('');
  const [confirm, setConfirm] = useState<'skip' | 'cancel' | null>(null);

  const add = useAddQuestion(claimId, failure);
  const remove = useRemoveQuestion(claimId, failure);
  const send = useSendQuestions(claimId, failure);
  const skip = useProceedWithout(claimId, failure);
  const logAttempt = useLogContactAttempt(claimId, failure);
  const saveAnswers = useSaveCallAnswers(claimId, failure);
  const busy =
    add.isPending ||
    remove.isPending ||
    send.isPending ||
    skip.isPending ||
    logAttempt.isPending ||
    saveAnswers.isPending;

  const questions = state.suggested;
  const picked = questions.filter((question) => ticked.has(question.id)).map((q) => q.id);
  const typed = (id: string) => (answers[id] ?? '').trim() !== '';
  const limit = attemptLimitReached(state);
  const workspace = mode !== null && !collapsed;
  const calling = workspace && mode === 'call';
  // No answer and the limit hide the questions: there is nothing to tick (prototype syncRqMode).
  const showQuestions = !calling || (outcome !== 'no_answer' && !limit);
  const dirty =
    picked.length > 0 ||
    added.length > 0 ||
    draft.trim() !== '' ||
    outcome !== null ||
    messageLeft ||
    note.trim() !== '' ||
    Object.values(answers).some((text) => text.trim() !== '');
  const canSave = outcome === 'answered' && picked.length > 0 && picked.every(typed);

  const clearInputs = () => {
    setTicked(new Set());
    setAdded([]);
    setDraft('');
    setOutcome(null);
    setAnswers({});
    setMessageLeft(false);
    setNote('');
  };
  const reset = () => {
    setMode(null);
    clearInputs();
  };
  const clearEntries = () => {
    // Questions added in this visit were saved at once; Cancel takes them back.
    for (const id of added) remove.mutate(id);
    reset();
  };
  const openMode = (next: 'send' | 'call') => {
    if (mode !== null && mode !== next) {
      for (const id of added) remove.mutate(id);
      clearInputs();
    }
    setMode(next);
    setCollapsed(false);
  };

  let status: ReactNode = t('claimFile.reflection.hint');
  if (callWindowOpen(state) && state.callWindowEndsAt !== null) {
    status = t('claimFile.reflection.call.window', {
      count: missedCalls(state).length,
      date: formatDateTime(state.callWindowEndsAt),
    });
  }

  const cancelButton = (
    <ConfirmPopover
      open={confirm === 'cancel'}
      onOpenChange={(open) => {
        setConfirm(open ? 'cancel' : null);
      }}
      danger
      icon={<X />}
      message={t('claimFile.reflection.cancelConfirm')}
      onConfirm={() => {
        setConfirm(null);
        clearEntries();
      }}
    >
      <button
        type="button"
        aria-haspopup={dirty ? 'dialog' : undefined}
        aria-expanded={dirty ? confirm === 'cancel' : undefined}
        disabled={busy}
        onClick={() => {
          if (dirty) setConfirm('cancel');
          else reset();
        }}
        className={cn(buttonClasses.base, buttonClasses.secondary, footerButton)}
      >
        {t('claimFile.reflection.cancel')}
      </button>
    </ConfirmPopover>
  );

  /** A footer action that stays focusable while unavailable, with what is missing as its hint. */
  const footerAction = ({
    ready,
    hint,
    icon,
    label,
    pending,
    onRun,
  }: {
    readonly ready: boolean;
    readonly hint: string;
    readonly icon: ReactNode;
    readonly label: string;
    readonly pending: boolean;
    readonly onRun: () => void;
  }) => (
    <>
      <SendHint show={!ready} text={hint}>
        <button
          type="button"
          aria-disabled={!ready || undefined}
          aria-describedby={ready ? undefined : hintId}
          aria-busy={pending || undefined}
          onClick={() => {
            if (!ready || busy) return;
            onRun();
          }}
          className={cn(
            buttonClasses.base,
            footerButton,
            ready ? buttonClasses.primary : unavailable,
          )}
        >
          {icon}
          <span>{label}</span>
        </button>
      </SendHint>
      <span id={hintId} hidden>
        {hint}
      </span>
    </>
  );

  let footer: ReactNode = null;
  if (mode === 'send') {
    footer = footerAction({
      ready: picked.length > 0,
      hint: t('claimFile.reflection.sendHint'),
      icon: <Send aria-hidden="true" />,
      label: t('claimFile.reflection.send'),
      pending: send.isPending,
      onRun: () => {
        // The card turns into the sent view as soon as the server answers, so the message is
        // sent from the promise, not from a callback of this card.
        send.mutateAsync(picked).then(
          () => {
            onNotify({
              text: t('claimFile.reflection.sent', { count: picked.length }),
              tone: 'success',
            });
          },
          () => undefined,
        );
      },
    });
  } else if (limit) {
    footer = null;
  } else if (outcome === 'no_answer') {
    footer = footerAction({
      ready: messageLeft,
      hint: t('claimFile.reflection.call.logHint'),
      icon: <PhoneMissed aria-hidden="true" />,
      label: t('claimFile.reflection.call.log'),
      pending: logAttempt.isPending,
      onRun: () => {
        // Saved straight away; the card goes back to the preview (DI-FR-RQ-12).
        logAttempt.mutate({ note }, { onSuccess: reset });
      },
    });
  } else {
    footer = footerAction({
      ready: canSave,
      hint: t('claimFile.reflection.call.saveHint'),
      icon: <Send aria-hidden="true" />,
      label: t('claimFile.reflection.call.save'),
      pending: saveAnswers.isPending,
      onRun: () => {
        saveAnswers.mutate(
          picked.map((questionId) => ({ questionId, answer: answers[questionId] ?? '' })),
        );
      },
    });
  }

  return (
    <RqCard
      id={RQ_CARD_ID}
      title={t('claimFile.reflection.title')}
      aiCount={aiCount}
      bodyId={bodyId}
      collapsible={mode !== null}
      collapsed={collapsed}
      onToggleCollapsed={() => {
        setCollapsed(!collapsed);
      }}
      status={
        <p role="status" className={rqStatusLine}>
          {status}
        </p>
      }
      right={
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            aria-pressed={mode === 'send'}
            disabled={busy}
            onClick={() => {
              openMode('send');
            }}
            className={modeButton}
          >
            <Send aria-hidden="true" />
            {t('claimFile.reflection.modes.send')}
          </button>
          <button
            type="button"
            aria-pressed={mode === 'call'}
            disabled={busy}
            onClick={() => {
              openMode('call');
            }}
            className={modeButton}
          >
            <Phone aria-hidden="true" />
            {t('claimFile.reflection.modes.call')}
          </button>
          <ConfirmPopover
            open={confirm === 'skip'}
            onOpenChange={(open) => {
              setConfirm(open ? 'skip' : null);
            }}
            eyebrow={t('common.confirm.eyebrow')}
            icon={<ArrowRight />}
            message={t('claimFile.reflection.skipConfirm')}
            onConfirm={() => {
              setConfirm(null);
              skip.mutate(undefined, { onSuccess: reset });
            }}
          >
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={confirm === 'skip'}
              disabled={busy}
              onClick={() => {
                setConfirm('skip');
              }}
              className={cn(modeButton, '[&_svg]:text-cf-slate-500')}
            >
              <ArrowRight aria-hidden="true" />
              {t('claimFile.reflection.modes.skip')}
            </button>
          </ConfirmPopover>
        </div>
      }
    >
      <div className="px-4 pt-1 pb-3">
        {calling && (
          <CallRow
            state={state}
            outcome={outcome}
            onOutcome={setOutcome}
            messageLeft={messageLeft}
            onMessageLeft={setMessageLeft}
            note={note}
            onNote={setNote}
            busy={busy}
          />
        )}
        {showQuestions && (
          <QuestionList
            questions={questions}
            selectable={workspace}
            ticked={ticked}
            busy={busy}
            divided={calling}
            onTick={(id, value) => {
              setTicked((previous) => {
                const next = new Set(previous);
                if (value) next.add(id);
                else next.delete(id);
                return next;
              });
              // Ticking a question on a call picks Call answered (DI-FR-RQ-14).
              if (calling && value) setOutcome('answered');
            }}
            onRemove={(id) => {
              remove.mutate(id, {
                onSuccess: () => {
                  setAdded((previous) => previous.filter((item) => item !== id));
                  setTicked((previous) => {
                    const next = new Set(previous);
                    next.delete(id);
                    return next;
                  });
                },
              });
            }}
            {...(calling
              ? {
                  answers: {
                    values: answers,
                    onChange: (id: string, text: string) => {
                      setAnswers((previous) => ({ ...previous, [id]: text }));
                    },
                  },
                }
              : {})}
          />
        )}
        {workspace && (
          <>
            {showQuestions && (
              <AddQuestionForm
                value={draft}
                onChange={setDraft}
                busy={busy}
                onAdd={(text) => {
                  add.mutate(text, {
                    onSuccess: (question) => {
                      setDraft('');
                      setAdded((previous) => [...previous, question.id]);
                      // Added questions start ticked (docs/03 §9.1 #5); on a call that picks
                      // Call answered, as a tick does.
                      setTicked((previous) => new Set(previous).add(question.id));
                      if (calling && !limit) setOutcome('answered');
                    },
                  });
                }}
              />
            )}
            <footer className="flex items-center justify-end gap-2 border-t border-dashed border-cf-blue-100 pt-2.5">
              {calling && limit && (
                <p role="status" className="m-0 mr-auto text-xs leading-[1.5] text-cf-slate-600">
                  {t('claimFile.reflection.call.limit', { max: state.maxCallAttempts })}
                </p>
              )}
              {cancelButton}
              {footer}
            </footer>
          </>
        )}
      </div>
    </RqCard>
  );
}

function SendHint({
  show,
  text,
  children,
}: {
  readonly show: boolean;
  readonly text: string;
  readonly children: ReactElement;
}) {
  return (
    <HoverTip text={text} openOnFocus disabled={!show}>
      {children}
    </HoverTip>
  );
}

/** Sent and awaiting a reply: the countdown from the server's deadline, the sent questions. */
function AwaitingCard({
  state,
  aiCount,
  bodyId,
  collapsed,
  onToggleCollapsed,
}: {
  readonly state: ReflectionState;
  readonly aiCount: number;
  readonly bodyId: string;
  readonly collapsed: boolean;
  readonly onToggleCollapsed: () => void;
}) {
  const { t } = useTranslation();
  const deadline = state.deadlineAt === null ? null : Date.parse(state.deadlineAt);
  const now = useNow(1000, deadline !== null);
  const expired = state.status === 'deadline_expired';
  const left = deadline === null ? 0 : deadline - now;
  const sentAt = state.sentAt ?? state.rounds.at(-1)?.sentAt ?? null;
  const date = sentAt ? formatDateTime(sentAt) : '';
  const spoken = spokenTimeLeft(left);

  let status: ReactNode = (
    <p role="status" className={rqStatusLine}>
      {t('claimFile.reflection.hint')}
    </p>
  );
  if (deadline !== null) {
    status = (
      <>
        <p aria-hidden="true" className={rqStatusLine}>
          {t('claimFile.reflection.sentHint', { date, left: formatTimeLeft(left) })}
        </p>
        {/* Spoken at a calmer pace than the visible countdown (CMP-A11Y-04). */}
        <p role="status" className="sr-only">
          {t('claimFile.reflection.sentAt', { date })}.{' '}
          {spoken.unit === 'moment'
            ? t('claimFile.reflection.spoken.moment')
            : t(`claimFile.reflection.spoken.${spoken.unit}`, { count: spoken.count })}
        </p>
      </>
    );
  }

  return (
    <RqCard
      id={RQ_CARD_ID}
      title={t('claimFile.reflection.title')}
      aiCount={aiCount}
      bodyId={bodyId}
      collapsible
      collapsed={collapsed}
      onToggleCollapsed={onToggleCollapsed}
      status={status}
      right={
        <span
          className={cn(
            'ml-auto inline-flex min-h-7 items-center gap-[7px] rounded-pill border px-2.5 py-[3px] text-xs leading-[1.5] font-bold whitespace-nowrap',
            expired
              ? 'border-orange-line bg-orange-bg text-orange'
              : 'border-cf-amber-200 bg-cf-amber-50 text-cf-amber-700',
          )}
        >
          <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
          {t(
            expired
              ? 'claimFile.reflection.status.deadlineExpired'
              : 'claimFile.reflection.status.awaiting',
          )}
        </span>
      }
    >
      <ul className="m-0 list-none px-4 pt-0.5 pb-2">
        {state.rounds.flatMap((round) =>
          round.questions.map((question) => (
            <RecordItem
              key={question.id}
              question={question}
              sentAt={round.sentAt ?? sentAt}
              closed={expired}
            />
          )),
        )}
      </ul>
    </RqCard>
  );
}
