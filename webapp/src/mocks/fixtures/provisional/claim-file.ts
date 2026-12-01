// PROVISIONAL — shape not confirmed by backend (docs/06 §4.3, docs/07 §1; gap G1).
// PLACEHOLDER — the quality ratings and the readiness inputs have no documented shape (G4).
//
// Paul Nader's sample claim file from the approved prototype
// (poc-reference/pages/claim-file-process-new.html; prototype-new.js CLAIM_FLAGS 1296–1301,
// READINESS_INPUTS 3462–3466). Every Dashboard claim opens this sample, as in the prototype
// (project owner decision, 1 Dec 2026). Fictional person (docs/01 A5).
//
// Dates come from Paul Nader's Dashboard row, so the claim file and the Dashboard agree
// (week ending and filed date relative to today, R9).
import type { ClaimFileDto, FlagDto } from '@/types/api/claims';
import type { QueueItemDto } from '@/types/api/queue';

export interface ReadinessSeed {
  readonly area: string;
  readonly label: string;
  readonly facts: { got: number; of: number };
  readonly documents: { got: number; of: number };
  readonly questions: { got: number; of: number };
}

/** The prototype's readiness inputs (got / needed). */
export const READINESS_SEEDS: readonly ReadinessSeed[] = [
  {
    area: 'ABLE',
    label: 'Able',
    facts: { got: 5, of: 7 },
    documents: { got: 2, of: 3 },
    questions: { got: 0, of: 0 },
  },
  {
    area: 'AVAILABLE',
    label: 'Available',
    facts: { got: 2, of: 4 },
    documents: { got: 1, of: 2 },
    questions: { got: 1, of: 1 },
  },
  {
    area: 'REFUSAL',
    label: 'Work Refusal',
    facts: { got: 3, of: 4 },
    documents: { got: 2, of: 3 },
    questions: { got: 1, of: 1 },
  },
];

/**
 * The prototype's readiness rule (prototype-new.js 3467–3480; the final formula is Q4):
 * each part is a percentage (0 of 0 counts as 100 %); an issue is the average of its three
 * parts; the overall figure is the average of the issues. The server will own this.
 */
export function readinessPercent(seed: ReadinessSeed): number {
  const part = ({ got, of }: { got: number; of: number }) => (of === 0 ? 100 : (got / of) * 100);
  return (part(seed.facts) + part(seed.documents) + part(seed.questions)) / 3;
}

export function claimFile(row: QueueItemDto): ClaimFileDto {
  const issues = READINESS_SEEDS.map((seed) => ({
    area: seed.area,
    label: seed.label,
    facts: seed.facts,
    documents: seed.documents,
    questions: seed.questions,
    percent: Math.round(readinessPercent(seed)),
  }));
  const overall =
    READINESS_SEEDS.reduce((sum, seed) => sum + readinessPercent(seed), 0) / READINESS_SEEDS.length;
  return {
    claim_id: row.claim_id,
    status: row.status,
    read_only: row.status === 'completed',
    claimant: { id: 'cl-4821', name: 'Paul Nader' },
    week_ending: row.benefit_week_ending,
    filed_at: row.filed_at,
    glance: {
      reported_circumstance: 'Hospitalization + childcare',
      conversation_quality: { score: 4, label: 'Good' },
      document_quality: { score: 3, label: 'Fair' },
      critical_facts: 18,
      unresolved_facts: 2,
      documents_required: 7,
      documents_received: 6,
    },
    readiness: { overall_percent: Math.round(overall), issues },
    issues: [
      { area: 'ABLE', label: 'Able To Work', decision: 'pending' },
      { area: 'AVAILABLE', label: 'Available For Work', decision: 'pending' },
      { area: 'REFUSAL', label: 'Work Refusal', decision: 'pending' },
    ],
    // Prototype claim-file-process-new.html 236–255, word for word (its own August dates).
    conclusion: {
      headline:
        'Based on the collected facts, supporting evidence, and applicable policy, the claimant meets the eligibility requirements for this benefit week. The medical limitation was temporary and ended during the claim week, with documented clearance and no refusal of suitable work.',
      paragraphs: [
        'Paul Nader filed a weekly certification for the week ending 08/08/2026 on 08/09/2026. The claim was flagged for review because the claimant reported being unable to work for part of the week due to a medical condition. ClaimInsights reviewed the claim conversation, uploaded documents, and employer records to evaluate three eligibility issues: Able To Work, Available For Work, and Work Refusal.',
        "The claimant slipped on ice on 08/03, fractured his right wrist, and was admitted through the emergency room. The Hospital Discharge Summary confirms a two-day admission from 08/03 to 08/04. A Doctor's Note dated 08/05 clears the claimant for light duty with temporary restrictions of no lifting over 10 pounds and no typing with the injured hand.",
      ],
    },
  };
}

/** The prototype's four Attention Required flags, in the prototype's own order. */
export function claimFlags(): FlagDto[] {
  const open = { state: 'open' as const, resolution: null };
  return [
    {
      id: 'date',
      severity: 'medium',
      title: 'Date discrepancy',
      text: 'Claimant stated the ER visit was on 08/03, but the Hospital Discharge Summary lists admission on 08/04.',
      ...open,
    },
    {
      id: 'availability',
      severity: 'medium',
      title: 'Availability not verified',
      text: "Availability after discharge on 08/05 is supported only by the claimant's statement. No employer schedule was provided to confirm shifts offered.",
      ...open,
    },
    {
      id: 'employer',
      severity: 'low',
      title: 'Unsigned employer response',
      text: 'The employer response received 08/07 states no suitable work was offered, but it has no signature or reference number.',
      ...open,
    },
    {
      id: 'childcare',
      severity: 'high',
      title: 'Childcare evidence not collected',
      text: 'The claimant reported childcare responsibilities during the week, but no childcare evidence has been collected. Availability for the full week cannot be confirmed without it.',
      ...open,
    },
  ];
}
