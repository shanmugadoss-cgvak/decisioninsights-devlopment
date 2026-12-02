// PLACEHOLDER — the decision draft shape is a gap (docs/06 §8 G7; Q7, Q21): one decision per
// issue with Allow / Deny / Clear, the overrides, your reasoning and the determination text.
//
// The sub-type lists are the prototype's sample lists (prototype-new.js 3519–3524); the codes
// are fictional, except Illness or Injury, which matches the issue fixture's code 1. The
// determination text starts as the AI reasoning, as in the prototype (prototype-new.js
// 3744–3748; docs/06 §6: suggested_eligibility_text, falling back to the reasoning).
import type { ClaimFileDto, DecisionDraftDto, IssueDraftDto } from '@/types/api/claims';

type Option = IssueDraftDto['subtype_options'][number];

const options = (first: number, labels: readonly string[]): Option[] =>
  labels.map((label, index) => ({ code: first + index, label }));

export const SUBTYPE_OPTIONS: Readonly<Record<string, readonly Option[]>> = {
  ABLE: options(1, [
    'Illness or Injury',
    'Hospitalization',
    'Medical restriction',
    'Pregnancy',
    'Other',
  ]),
  AVAILABLE: options(11, [
    'Family Responsibilities',
    'Childcare',
    'Transportation',
    'Schedule restriction',
    'Other',
  ]),
  REFUSAL: options(21, [
    'Corona Virus Related',
    'Unsuitable work',
    'Wage too low',
    'Distance / commute',
    'Other',
  ]),
};
const OTHER_OPTIONS = options(99, ['Other']);

/** A fresh draft: both boxes ticked (agreeing with the AI) and the AI text, nothing submitted. */
export function decisionDraft(
  issues: ClaimFileDto['issues'],
  at: Date,
  version = 1,
): DecisionDraftDto {
  return {
    version: String(version),
    updated_at: at.toISOString(),
    issues: issues.map((issue) => ({
      area: issue.area,
      accept_subtype: true,
      // No AI decision (insufficient basis): the decision has to be chosen.
      accept_decision: issue.recommendation !== 'insufficient_basis',
      subtype: null,
      decision: null,
      your_reasoning: '',
      determination_text: issue.conclusion.reason,
      ai_determination_text: issue.conclusion.reason,
      subtype_options: [...(SUBTYPE_OPTIONS[issue.area] ?? OTHER_OPTIONS)],
      reasoning_accepted: false,
      reasoning_additions: [],
      submitted_at: null,
      outcome: null,
      override: false,
    })),
  };
}
