/**
 * Reflection Questions rules (docs/03 §2.5, §9; DI-FR-RQ-*). Pure functions over the server's
 * state: the browser shows the status, deadlines and lock; it never decides them (docs/04 §7.3).
 */
import type { ContactAttempt, ReflectionState, RqQuestion } from '@/types/models';

/** The regular check while the questions are out (DI-FR-RQ-09). */
export const POLL_MS = 30_000;

/** Statuses in which the step is still waiting for the adjudicator. */
const OPEN = ['need_review', 'no_questions'] as const;
/** Statuses in which the card stays in the Decision section. */
const IN_PROGRESS = ['need_review', 'no_questions', 'sent', 'deadline_expired'] as const;

export function isOpen(state: ReflectionState): boolean {
  return (OPEN as readonly string[]).includes(state.status);
}

/** The Reflection card shows until the step is done; then it leaves the section (DI-FR-RQ-18). */
export function showsReflectionCard(state: ReflectionState): boolean {
  return (IN_PROGRESS as readonly string[]).includes(state.status);
}

/** Every question sent so far, oldest round first. */
export function sentQuestions(state: ReflectionState): RqQuestion[] {
  return state.rounds.flatMap((round) => round.questions);
}

/** Answers are in: the claimant replied, or they were recorded on a call (DI-FR-RQ-19). */
export function hasAnswers(state: ReflectionState): boolean {
  return sentQuestions(state).some((question) => question.answer !== null);
}

/** A claimant reply the adjudicator has not opened yet (DI-FR-RQ-20, Q13). */
export function isNewResponse(state: ReflectionState): boolean {
  return state.status === 'received' && !state.responsesViewed && hasAnswers(state);
}

/** The responses card title: the claimant's reply, or the adjudicator's own record. */
export function responsesTitleKey(state: ReflectionState): 'responses' | 'record' {
  return state.status === 'received' ? 'responses' : 'record';
}

/** The decision lock, derived from the server and never stored (DI-FR-SH-07). */
export function decisionLock(state: ReflectionState | undefined): { readonly locked: boolean } {
  return { locked: state?.locked ?? true };
}

/** The unanswered calls logged so far, oldest first (DI-FR-RQ-13). */
export function missedCalls(state: ReflectionState): ContactAttempt[] {
  return state.contactAttempts.filter(
    (attempt) => attempt.type === 'call' && attempt.outcome === 'no_answer',
  );
}

/** Every allowed call was made without an answer (DI-FR-RQ-10, -15). */
export function attemptLimitReached(state: ReflectionState): boolean {
  return missedCalls(state).length >= state.maxCallAttempts;
}

/**
 * The attempt the chip names: "Call attempt n of 2" counts the call about to be made, and stays
 * at the limit once it is reached (prototype-new.js 2678–2681).
 */
export function currentAttempt(state: ReflectionState): number {
  return Math.min(missedCalls(state).length + 1, state.maxCallAttempts);
}

/** A call-back window is open: an unanswered call was logged and the step is still open. */
export function callWindowOpen(state: ReflectionState): boolean {
  return state.status === 'need_review' && state.callWindowEndsAt !== null;
}

/**
 * Time left as the prototype shows it (prototype-new.js fmtLeft): "47h 59m", then "59m 30s"
 * under an hour, then "30s". Never below zero.
 */
export function formatTimeLeft(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours > 0) return `${String(hours)}h ${String(minutes).padStart(2, '0')}m`;
  if (minutes > 0) return `${String(minutes)}m ${String(seconds).padStart(2, '0')}s`;
  return `${String(seconds)}s`;
}

/**
 * The same time for screen readers, at a calmer pace (CMP-A11Y-04): whole hours, then every
 * five minutes under an hour, then "less than a minute".
 */
export function spokenTimeLeft(ms: number): {
  readonly unit: 'hours' | 'minutes' | 'moment';
  readonly count: number;
} {
  const minutes = Math.max(0, Math.ceil(ms / 60_000));
  if (minutes >= 60) return { unit: 'hours', count: Math.floor(minutes / 60) };
  if (minutes > 1) return { unit: 'minutes', count: Math.ceil(minutes / 5) * 5 };
  return { unit: 'moment', count: 0 };
}

/**
 * When to check the server next: every 30 s while the questions are out or a call-back window is
 * open, and once just after the deadline or the window's end so a closed request shows at once
 * (DI-FR-RQ-09, -17). False: no polling.
 */
export function reflectionPollMs(state: ReflectionState | undefined, now: number): number | false {
  if (!state) return false;
  const waiting = state.status === 'sent' || state.status === 'deadline_expired';
  if (!waiting && !callWindowOpen(state)) return false;
  const end = waiting ? state.deadlineAt : state.callWindowEndsAt;
  const deadline = end === null ? Number.NaN : Date.parse(end);
  const left = deadline - now;
  if (Number.isFinite(left) && left > 0 && left < POLL_MS) return left + 1_000;
  return POLL_MS;
}
