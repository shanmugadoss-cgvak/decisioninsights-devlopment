// PROVISIONAL — docs/07 §1 ReflectionState and RqQuestion. PLACEHOLDER (gap G10, Q13):
// `how_proceeded`, `responses_viewed`, `close_reason`, a contact attempt's `message_left`, and the
// answer's `source` and `documents`.
//
// The prototype's two AI questions and its sample answers (prototype-new.js 3376–3390, 3218),
// in each state a mock scenario starts from. The mock "server" (claims.mock.ts) moves the state
// on from there with the rules below.
import type { ReflectionStateDto, RqQuestionDto } from '@/types/api/claims';
import type { MockScenario } from '../../scenario';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** The claimant has 48 hours to answer (Q5, Q22 — working answer). */
export const RESPONSE_WINDOW_MS = 48 * HOUR;
/** An initial round and one follow-up round (Q10 — working answer). */
export const MAX_ROUNDS = 2;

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
const CLAIMANT = 'Paul Nader';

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
    suggested: QUESTIONS.map((_, index) => question(index, 'suggested')),
    rounds: [],
    contact_attempts: [],
    how_proceeded: null,
    responses_viewed: false,
    close_reason: null,
  };
}

/** The reflection state of Paul Nader's sample claim for a mock scenario. */
export function reflectionState(scenario: MockScenario, now: Date): ReflectionStateDto {
  const at = (minutesAgo: number) => new Date(now.getTime() - minutesAgo * MINUTE).toISOString();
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
    case 'reflection-no-questions':
      return { ...initial(), status: 'no_questions', suggested: [] };
    default:
      return initial();
  }
}
