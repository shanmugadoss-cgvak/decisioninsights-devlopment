// PROVISIONAL — docs/07 §1 ReflectionState and RqQuestion. PLACEHOLDER (gap G10, Q13):
// `how_proceeded`, `responses_viewed`, `close_reason`, a contact attempt's `message_left`, and the
// answer's `source` and `documents`.
//
// The prototype's two AI questions and its sample answers (prototype-new.js 3376–3390, 3218),
// in each state a mock scenario starts from. The mock "server" (claims.mock.ts) moves the state
// on from there with the rules below.
import { TZDate } from '@date-fns/tz';
import type { ReflectionStateDto, RqQuestionDto } from '@/types/api/claims';
import type { MockScenario } from '../../scenario';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** The claimant has 48 hours to answer (Q5, Q22 — working answer). */
export const RESPONSE_WINDOW_MS = 48 * HOUR;
/** An initial round and one follow-up round (Q10 — working answer). */
export const MAX_ROUNDS = 2;
/** Unanswered calls allowed per request, a single server setting (Q5 — working answer). */
export const MAX_CALL_ATTEMPTS = 2;
/** The call-back window: full business days from 12 AM tonight (Q5 — working answer). */
export const CALL_WINDOW_BUSINESS_DAYS = 2;

/**
 * The call-back deadline the server sets after an unanswered call (prototype-new.js 1914–1926):
 * `businessDays` full business days counted from the next 12 AM in the agency time zone,
 * Saturday and Sunday skipped; holidays are not (Q5). E.g. Tuesday 10/27 → Friday 10/30, 12 AM.
 */
export function callBackDeadline(
  from: Date,
  timeZone: string,
  businessDays = CALL_WINDOW_BUSINESS_DAYS,
): Date {
  const local = new TZDate(from.getTime(), timeZone);
  const day = new TZDate(local.getFullYear(), local.getMonth(), local.getDate() + 1, timeZone);
  let counted = 0;
  while (counted < businessDays) {
    const weekday = day.getDay();
    if (weekday !== 0 && weekday !== 6) counted += 1;
    day.setDate(day.getDate() + 1);
  }
  return new Date(day.getTime());
}

const QUESTIONS = [
  {
    id: 'rq-1',
    text: 'Was Paul available after discharge?',
    answer: 'Yes, available after discharge on 08/05 with no restrictions.',
    // The prototype's sample upload for this answer.
    documents: ['Discharge clearance note'],
  },
  {
    id: 'rq-2',
    text: 'Did Paul refuse suitable work?',
    answer: 'No, no suitable work was refused.',
    documents: [],
  },
] as const;

/** The fictional claimant's answer to a question the adjudicator added. */
const ADDED_QUESTION_ANSWER = 'Sample answer from the claimant portal (fictional).';
export const CLAIMANT = 'Paul Nader';

function question(
  index: number,
  state: RqQuestionDto['state'],
  answer: RqQuestionDto['answer'] = null,
): RqQuestionDto {
  const sample = QUESTIONS[index];
  if (!sample) throw new Error(`No sample question ${String(index)}`);
  return { id: sample.id, text: sample.text, origin: 'ai', follow_up: false, state, answer };
}

/** A question answered by the claimant (online) or recorded on a call. */
export function answered(
  source: RqQuestionDto,
  at: string,
  how: 'claimant' | 'call',
  recordedBy: string | null = null,
): RqQuestionDto {
  const sample = QUESTIONS.find((item) => item.id === source.id);
  return {
    ...source,
    state: 'answered',
    answer: {
      text: sample?.answer ?? ADDED_QUESTION_ANSWER,
      at,
      by: CLAIMANT,
      on_behalf_of: how === 'call' ? recordedBy : null,
      source: how,
      documents: how === 'claimant' && sample ? [...sample.documents] : [],
    },
  };
}

/** Not yet reviewed: the AI's questions, nothing sent, the decision locked. */
function initial(): ReflectionStateDto {
  return {
    status: 'need_review',
    decision_locked: true,
    last_audit: null,
    max_rounds: MAX_ROUNDS,
    current_round: 0,
    sent_at: null,
    deadline_at: null,
    call_window_ends_at: null,
    // The mock server fills this in when the state is read (claims.mock.ts).
    call_back_by: null,
    max_call_attempts: MAX_CALL_ATTEMPTS,
    suggested: QUESTIONS.map((_, index) => question(index, 'suggested')),
    rounds: [],
    contact_attempts: [],
    how_proceeded: null,
    responses_viewed: false,
    close_reason: null,
  };
}

/** The reflection state of Paul Nader's sample claim for a mock scenario. */
export function reflectionState(
  scenario: MockScenario,
  now: Date,
  timeZone = 'America/New_York',
): ReflectionStateDto {
  const at = (minutesAgo: number) => new Date(now.getTime() - minutesAgo * MINUTE).toISOString();
  /** Unanswered calls, the first `minutesAgo[0]` minutes ago; its call-back window stays. */
  const missedCalls = (...minutesAgo: number[]): ReflectionStateDto => ({
    ...initial(),
    last_audit: { action: 'contact_attempt', at: at(minutesAgo.at(-1) ?? 0) },
    call_window_ends_at: callBackDeadline(
      new Date(now.getTime() - (minutesAgo[0] ?? 0) * MINUTE),
      timeZone,
    ).toISOString(),
    contact_attempts: minutesAgo.map((ago, index) => ({
      type: 'call' as const,
      outcome: 'no_answer' as const,
      message_left: true,
      note: index === 0 ? 'Voicemail left on mobile.' : null,
      at: at(ago),
    })),
  });
  const sent = (minutesAgo: number): ReflectionStateDto => ({
    ...initial(),
    status: 'sent',
    last_audit: { action: 'sent', at: at(minutesAgo) },
    current_round: 1,
    sent_at: at(minutesAgo),
    deadline_at: new Date(now.getTime() - minutesAgo * MINUTE + RESPONSE_WINDOW_MS).toISOString(),
    suggested: [],
    rounds: [
      {
        round: 1,
        channel: 'portal',
        sent_at: at(minutesAgo),
        questions: QUESTIONS.map((_, index) => question(index, 'sent')),
      },
    ],
  });
  switch (scenario) {
    case 'reflection-sent':
      return sent(120);
    // Sent 49 hours ago: the deadline passed an hour ago, so the server closes it when read.
    case 'reflection-deadline-passed':
      return sent(49 * 60);
    case 'reflection-received': {
      const base = sent(120);
      return {
        ...base,
        status: 'received',
        decision_locked: false,
        last_audit: { action: 'received', at: at(30) },
        rounds: base.rounds.map((round) => ({
          ...round,
          questions: round.questions.map((item) => answered(item, at(30), 'claimant')),
        })),
        how_proceeded: 'sent_to_claimant',
      };
    }
    case 'reflection-handled':
      return {
        ...initial(),
        status: 'handled',
        decision_locked: false,
        last_audit: { action: 'handled', at: at(20) },
        current_round: 1,
        suggested: [],
        rounds: [
          {
            round: 1,
            channel: 'phone',
            sent_at: at(25),
            questions: QUESTIONS.map((_, index) =>
              answered(question(index, 'sent'), at(20), 'call', 'Sarah Johnson'),
            ),
          },
        ],
        contact_attempts: [
          { type: 'call', outcome: 'answered', message_left: false, note: null, at: at(25) },
        ],
        how_proceeded: 'called_claimant',
        responses_viewed: true,
      };
    case 'reflection-skipped':
      return {
        ...initial(),
        status: 'proceeded',
        decision_locked: false,
        last_audit: { action: 'proceeded', at: at(15) },
        how_proceeded: 'skipped',
      };
    case 'reflection-call-logged':
      return missedCalls(90);
    case 'reflection-call-limit':
      return missedCalls(90, 30);
    // The first call was a week ago, so its call-back window has ended; the server closes it when read.
    case 'reflection-call-window-passed':
      return missedCalls(7 * 24 * 60);
    case 'reflection-no-questions':
      return { ...initial(), status: 'no_questions', suggested: [] };
    default:
      return initial();
  }
}
