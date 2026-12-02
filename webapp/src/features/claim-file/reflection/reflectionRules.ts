/**
 * Reflection Questions rules (docs/03 §2.5, §9; DI-FR-RQ-*). Pure functions over the server's
 * state: the browser shows the status, deadlines and lock; it never decides them (docs/04 §7.3).
 */
import type { ReflectionState, RqQuestion } from '@/types/models';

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
 * When to check the server next: every 30 s while the questions are out, and once just after
 * the deadline so a closed request shows at once (DI-FR-RQ-09, -17). False: no polling.
 */
export function reflectionPollMs(state: ReflectionState | undefined, now: number): number | false {
  if (!state || (state.status !== 'sent' && state.status !== 'deadline_expired')) return false;
  const deadline = state.deadlineAt === null ? Number.NaN : Date.parse(state.deadlineAt);
  const left = deadline - now;
  if (Number.isFinite(left) && left > 0 && left < POLL_MS) return left + 1_000;
  return POLL_MS;
}
