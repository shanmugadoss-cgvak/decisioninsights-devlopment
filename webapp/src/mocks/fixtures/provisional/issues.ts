// PROVISIONAL — shape from docs/07 §1 Issue, not confirmed by backend; the facts table and
// the per-issue conclusion are PLACEHOLDER (G6).
//
// The three eligibility issues of Paul Nader's sample claim, word for word from the approved
// prototype (claim-file-process-new.html 273–612). Turn IDs refer to the conversation fixture
// (q/a + exchange number); document IDs to the documents fixture. The prototype's own data
// slips are fixed and recorded (docs/03 §7.3): the Work Refusal "No" answer is a No, and the
// Able documents are listed once.
import type { ClaimFileDto } from '@/types/api/claims';

type IssueDto = ClaimFileDto['issues'][number];

const turns = (...exchanges: number[]) =>
  exchanges.flatMap((n) => [`q${String(n)}`, `a${String(n)}`]);

const established = (
  question: string,
  answer: string,
  evidence: string,
  confidence: number,
): IssueDto['facts'][number] => ({ question, answer, status: 'ESTABLISHED', evidence, confidence });

export const ISSUES: readonly IssueDto[] = [
  {
    area: 'ABLE',
    label: 'Able To Work',
    short_label: 'Able',
    decision: 'pending',
    claimant_answer: true,
    ai_finding: false,
    subtype: { code: 1, label: 'Illness or Injury' },
    recommendation: 'deny',
    confidence: 98,
    facts: [
      established(
        'What made claimant unable to work',
        'Slipped on ice, broke right wrist, ER',
        'Hospital Discharge Summary',
        88,
      ),
      established('Date incapacity began', '2026-08-03', 'Hospital Discharge Summary', 90),
      established(
        'Dates unable to work',
        'Entire week (limited 2 days)',
        'Hospital Discharge Summary',
        90,
      ),
      established(
        'Medical work restrictions',
        'No lifting >10 lbs, no typing',
        'Claimant + hospital record',
        88,
      ),
      {
        question: 'Supporting medical documentation',
        answer: null,
        status: 'NOT_PROVIDED',
        evidence: 'N/A',
        confidence: 50,
      },
      established(
        'Able to work now',
        'Not yet; cast off Sept 3 — but cleared 08/05 per note',
        'Claimant statement',
        88,
      ),
    ],
    conclusion: {
      headline: 'No disqualifying condition identified',
      text: 'Medical limitation was temporary and ended during the claim week. Hospitalization covered 08/03–08/04 with clearance on 08/05. Available after discharge and no work was refused.',
      reason:
        'Based on the collected facts, supporting evidence, and applicable policy, the claimant meets the eligibility requirements for this benefit week. The medical limitation was temporary and ended during the claim week, with documented clearance and no refusal of suitable work.',
      key_findings: [
        {
          title: 'Hospitalized for 2 days (08/03–08/04)',
          detail: 'confirmed via Hospital Discharge Summary',
        },
        {
          title: 'Cleared to work on 08/05 with no restrictions',
          detail: "documented in Doctor's Note",
        },
        {
          title: 'Available for all scheduled shifts after discharge',
          detail: 'confirmed in claim conversation',
        },
        {
          title: 'Completed two required work search contacts',
          detail: 'no offers declined, verified via Work Search Record',
        },
      ],
    },
    conversation_turn_ids: turns(1, 3, 6, 10),
    document_ids: ['doc-hds', 'doc-note'],
  },
  {
    area: 'AVAILABLE',
    label: 'Available For Work',
    short_label: 'Available',
    decision: 'pending',
    claimant_answer: true,
    ai_finding: true,
    subtype: null,
    recommendation: 'no_issue',
    confidence: 94,
    facts: [
      established(
        'Available after discharge',
        'Yes — from 08/05',
        'Claimant + hospital record',
        90,
      ),
      established('Transportation', 'Available', 'Claimant statement', 88),
    ],
    conclusion: {
      headline: 'Availability requirement met',
      text: 'The claimant confirmed availability for all scheduled shifts after discharge on 08/05. Transportation and schedule confirmed, no conflicts.',
      reason:
        'Claimant stated availability immediately after medical clearance on 08/05. No schedule conflicts or transportation issues were reported, satisfying availability criteria for the week.',
      key_findings: [
        { title: 'Available after discharge — Yes', detail: 'from 08/05 per transcript' },
        { title: 'Schedule confirmed', detail: 'no shifts missed post-discharge' },
        { title: 'Transportation available', detail: 'confirmed by claimant' },
      ],
    },
    conversation_turn_ids: turns(2, 4, 7, 8),
    document_ids: ['doc-transcript', 'doc-schedule'],
  },
  {
    area: 'REFUSAL',
    label: 'Work Refusal',
    short_label: 'Work Refusal',
    decision: 'pending',
    claimant_answer: false,
    ai_finding: false,
    subtype: null,
    recommendation: 'no_issue',
    confidence: 88,
    facts: [
      established('Work refusal', 'None reported', 'Claimant statement', 92),
      established('Work search contacts', '2 completed', 'Work Search Record', 90),
    ],
    conclusion: {
      headline: 'No refusal reported',
      text: 'No offer of suitable work was made or declined during this benefit week. Employer record aligns with claimant statement; two work-search contacts completed, no offers declined.',
      reason:
        'No suitable work was refused. Claimant completed required work-search contacts and employer records show no offers were made or declined during the period.',
      key_findings: [
        { title: 'No offers declined', detail: 'employer record aligned' },
        { title: 'Work search contacts — 2 completed', detail: 'verified via Work Search Record' },
        { title: 'Employer response — no offer made', detail: 'confirmed' },
      ],
    },
    conversation_turn_ids: turns(5, 9, 11, 12),
    document_ids: ['doc-work-search', 'doc-employer'],
  },
];
