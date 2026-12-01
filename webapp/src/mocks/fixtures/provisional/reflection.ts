// PROVISIONAL — docs/07 §1 ReflectionState (subset) and RqQuestion; `how_proceeded` and the
// answer's `source` and `documents` are PLACEHOLDER (gap G10).
//
// The prototype's two AI questions and its sample answers (prototype-new.js 3376–3390, 3218),
// in each state the rail can show. The full workflow (send, call, skip) arrives at M9.
import type { ReflectionSummaryDto, RqQuestionDto } from '@/types/api/claims';
import type { MockScenario } from '../../scenario';

const MINUTE = 60_000;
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

function question(
  index: number,
  state: RqQuestionDto['state'],
  answer: RqQuestionDto['answer'] = null,
): RqQuestionDto {
  const sample = QUESTIONS[index];
  if (!sample) throw new Error(`No sample question ${String(index)}`);
  return { id: sample.id, text: sample.text, origin: 'ai', follow_up: false, state, answer };
}

/** The reflection state of Paul Nader's sample claim for a mock scenario. */
export function reflectionState(scenario: MockScenario, now: Date): ReflectionSummaryDto {
  const at = (minutesAgo: number) => new Date(now.getTime() - minutesAgo * MINUTE).toISOString();
  const suggested = QUESTIONS.map((_, index) => question(index, 'suggested'));
  const answered = (source: 'claimant' | 'call', minutesAgo: number) =>
    QUESTIONS.map((sample, index) =>
      question(index, 'answered', {
        text: sample.answer,
        at: at(minutesAgo),
        by: 'Paul Nader',
        on_behalf_of: source === 'call' ? 'Sarah Johnson' : null,
        source,
        documents: source === 'claimant' ? [...sample.documents] : [],
      }),
    );
  switch (scenario) {
    case 'reflection-sent':
      return {
        status: 'sent',
        decision_locked: true,
        last_audit: { action: 'sent', at: at(120) },
        suggested: [],
        rounds: [
          {
            round: 1,
            channel: 'portal',
            sent_at: at(120),
            questions: QUESTIONS.map((_, index) => question(index, 'sent')),
          },
        ],
        how_proceeded: null,
      };
    case 'reflection-received':
      return {
        status: 'received',
        decision_locked: false,
        last_audit: { action: 'received', at: at(30) },
        suggested: [],
        rounds: [
          { round: 1, channel: 'portal', sent_at: at(120), questions: answered('claimant', 30) },
        ],
        how_proceeded: 'sent_to_claimant',
      };
    case 'reflection-handled':
      return {
        status: 'handled',
        decision_locked: false,
        last_audit: { action: 'handled', at: at(20) },
        suggested: [],
        rounds: [{ round: 1, channel: 'phone', sent_at: at(25), questions: answered('call', 20) }],
        how_proceeded: 'called_claimant',
      };
    case 'reflection-skipped':
      return {
        status: 'proceeded',
        decision_locked: false,
        last_audit: { action: 'proceeded', at: at(15) },
        suggested,
        rounds: [],
        how_proceeded: 'skipped',
      };
    default:
      return {
        status: 'need_review',
        decision_locked: true,
        last_audit: null,
        suggested,
        rounds: [],
        how_proceeded: null,
      };
  }
}
