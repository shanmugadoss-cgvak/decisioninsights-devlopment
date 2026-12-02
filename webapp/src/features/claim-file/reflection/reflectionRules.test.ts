import { describe, expect, it } from 'vitest';
import { reflectionOf } from '@/test/reflection';
import type { RqQuestion } from '@/types/models';
import type { ContactAttempt } from '@/types/models';
import {
  attemptLimitReached,
  callWindowOpen,
  currentAttempt,
  decisionLock,
  formatTimeLeft,
  hasAnswers,
  isNewResponse,
  isOpen,
  missedCalls,
  POLL_MS,
  reflectionPollMs,
  responsesTitleKey,
  sentQuestions,
  showsReflectionCard,
  spokenTimeLeft,
} from './reflectionRules';

const question = (overrides: Partial<RqQuestion> = {}): RqQuestion => ({
  id: 'q1',
  text: 'Was Paul available after discharge?',
  origin: 'ai',
  followUp: false,
  state: 'sent',
  answer: null,
  ...overrides,
});
const answered = question({
  state: 'answered',
  answer: {
    text: 'Yes.',
    at: '2026-12-02T10:00:00Z',
    by: 'Paul Nader',
    onBehalfOf: null,
    source: 'claimant',
    documents: [],
  },
});
const round = (questions: RqQuestion[]) => ({
  round: 1,
  channel: 'portal' as const,
  sentAt: '2026-12-02T09:00:00Z',
  questions,
});

describe('reflection rules (docs/03 §9)', () => {
  it('shows the card until the step is resolved', () => {
    for (const status of ['need_review', 'no_questions', 'sent', 'deadline_expired'] as const) {
      expect(showsReflectionCard(reflectionOf({ status }))).toBe(true);
    }
    for (const status of ['received', 'handled', 'proceeded', 'closed'] as const) {
      expect(showsReflectionCard(reflectionOf({ status }))).toBe(false);
    }
    expect(isOpen(reflectionOf())).toBe(true);
    expect(isOpen(reflectionOf({ status: 'sent' }))).toBe(false);
  });

  it('finds the sent questions and whether answers are in', () => {
    const state = reflectionOf({ status: 'received', rounds: [round([question(), answered])] });
    expect(sentQuestions(state)).toHaveLength(2);
    expect(hasAnswers(state)).toBe(true);
    expect(hasAnswers(reflectionOf({ rounds: [round([question()])] }))).toBe(false);
  });

  it('marks a claimant reply as new until it is viewed (Q13)', () => {
    const state = reflectionOf({ status: 'received', rounds: [round([answered])] });
    expect(isNewResponse(state)).toBe(true);
    expect(isNewResponse({ ...state, responsesViewed: true })).toBe(false);
    expect(isNewResponse({ ...state, status: 'handled' })).toBe(false);
    expect(responsesTitleKey(state)).toBe('responses');
    expect(responsesTitleKey({ ...state, status: 'handled' })).toBe('record');
  });

  it('takes the lock from the server and stays locked while loading', () => {
    expect(decisionLock(undefined).locked).toBe(true);
    expect(decisionLock(reflectionOf({ locked: false })).locked).toBe(false);
  });

  it('formats the countdown like the prototype', () => {
    expect(formatTimeLeft(48 * 3_600_000)).toBe('48h 00m');
    expect(formatTimeLeft(47 * 3_600_000 + 59 * 60_000 + 30_000)).toBe('47h 59m');
    expect(formatTimeLeft(59 * 60_000 + 30_000)).toBe('59m 30s');
    expect(formatTimeLeft(30_000)).toBe('30s');
    expect(formatTimeLeft(-5_000)).toBe('0s');
  });

  it('speaks the time left at a calmer pace', () => {
    expect(spokenTimeLeft(48 * 3_600_000)).toEqual({ unit: 'hours', count: 48 });
    expect(spokenTimeLeft(47 * 3_600_000 + 1)).toEqual({ unit: 'hours', count: 47 });
    expect(spokenTimeLeft(12 * 60_000)).toEqual({ unit: 'minutes', count: 15 });
    expect(spokenTimeLeft(30_000)).toEqual({ unit: 'moment', count: 0 });
  });

  it('checks every 30 s while the questions are out, and once just after the deadline', () => {
    const now = Date.parse('2026-12-02T10:00:00Z');
    const sent = reflectionOf({ status: 'sent', deadlineAt: '2026-12-04T10:00:00Z' });
    expect(reflectionPollMs(sent, now)).toBe(POLL_MS);
    expect(
      reflectionPollMs({ ...sent, deadlineAt: new Date(now + 10_000).toISOString() }, now),
    ).toBe(11_000);
    expect(
      reflectionPollMs({ ...sent, deadlineAt: new Date(now - 10_000).toISOString() }, now),
    ).toBe(POLL_MS);
    expect(reflectionPollMs(reflectionOf({ status: 'deadline_expired' }), now)).toBe(POLL_MS);
    expect(reflectionPollMs(reflectionOf(), now)).toBe(false);
    expect(reflectionPollMs(reflectionOf({ status: 'received' }), now)).toBe(false);
    expect(reflectionPollMs(undefined, now)).toBe(false);
  });

  it('counts the unanswered calls against the server limit (DI-FR-RQ-11)', () => {
    const call = (outcome: ContactAttempt['outcome'], at: string): ContactAttempt => ({
      type: 'call',
      outcome,
      messageLeft: outcome === 'no_answer',
      note: null,
      at,
    });
    const none = reflectionOf();
    expect(missedCalls(none)).toEqual([]);
    expect(currentAttempt(none)).toBe(1);
    expect(attemptLimitReached(none)).toBe(false);

    const one = reflectionOf({
      callWindowEndsAt: '2026-12-05T05:00:00Z',
      contactAttempts: [
        call('no_answer', '2026-12-02T10:00:00Z'),
        {
          type: 'email',
          outcome: 'sent',
          messageLeft: false,
          note: null,
          at: '2026-12-02T11:00:00Z',
        },
      ],
    });
    expect(missedCalls(one)).toHaveLength(1);
    expect(currentAttempt(one)).toBe(2);
    expect(attemptLimitReached(one)).toBe(false);
    expect(callWindowOpen(one)).toBe(true);

    const two = {
      ...one,
      contactAttempts: [...one.contactAttempts, call('no_answer', '2026-12-02T12:00:00Z')],
    };
    expect(currentAttempt(two)).toBe(2);
    expect(attemptLimitReached(two)).toBe(true);
    // The limit comes from the server (G10).
    expect(attemptLimitReached({ ...two, maxCallAttempts: 3 })).toBe(false);
    expect(currentAttempt({ ...two, maxCallAttempts: 3 })).toBe(3);

    // Only an open step has a call window running.
    expect(callWindowOpen({ ...one, status: 'sent' })).toBe(false);
    expect(callWindowOpen({ ...one, callWindowEndsAt: null })).toBe(false);
  });

  it('checks every 30 s while a call window is open, and once just after it ends', () => {
    const now = Date.parse('2026-12-02T10:00:00Z');
    const open = reflectionOf({ callWindowEndsAt: '2026-12-05T05:00:00Z' });
    expect(reflectionPollMs(open, now)).toBe(POLL_MS);
    expect(
      reflectionPollMs({ ...open, callWindowEndsAt: new Date(now + 5_000).toISOString() }, now),
    ).toBe(6_000);
    expect(reflectionPollMs({ ...open, status: 'handled' }, now)).toBe(false);
  });
});
