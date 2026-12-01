// PROVISIONAL — shape not confirmed by backend (Spec §5.3 / PRD §8.5; docs/06 §4.2, gap G3).
//
// The eight claimants of the approved prototype (poc-reference/pages/adjudicator-dashboard.html,
// rows 102–141), with their names, last four SSN digits, claim IDs, priorities, statuses,
// issues, amounts, employers, document counts and notes. Fictional people (docs/01 A5).
//
// Dates are relative to "now" in the agency time zone, so the Dashboard always shows them
// inside its default "last 30 days" filed range (known prototype defect, docs/03 §4.4, R9).
// The prototype's contradictions are fixed: "Filed" is the real filed date, and the summary
// cards are worked out from these rows by the mock server.
import { TZDate } from '@date-fns/tz';
import { addDays } from 'date-fns';
import type { QueueItemDto } from '@/types/api/queue';

/** A claim as the mock server keeps it: the API item plus when it was completed. */
export interface MockQueueClaim {
  readonly item: QueueItemDto;
  /** ISO instant the claim was completed (completed claims only). */
  readonly completedAt: string | null;
}

interface Seed {
  readonly id: string;
  readonly name: string;
  readonly ssnLast4: string;
  readonly priority: QueueItemDto['priority'];
  readonly status: QueueItemDto['status'];
  /** Due: days from today and the time of day (24 h) in the agency time zone. */
  readonly due: readonly [days: number, hour: number, minute: number];
  readonly filedDaysAgo: number;
  readonly weekEndingDaysAgo: number;
  readonly confidence: number;
  readonly issue: string;
  readonly amount: number;
  readonly employer: string;
  readonly documents: number;
  readonly note: string;
  /** Completed claims: days ago and time of day. */
  readonly completed?: readonly [daysAgo: number, hour: number, minute: number];
}

const SEEDS: readonly Seed[] = [
  {
    id: 'CLM-2024-0520-001234',
    name: 'Paul Nader',
    ssnLast4: '4821',
    priority: 'high',
    status: 'in_progress',
    due: [0, 16, 0],
    filedDaysAgo: 1,
    weekEndingDaysAgo: 6,
    confidence: 92,
    issue: 'Availability (Medical)',
    amount: 486,
    employer: 'Northstar Logistics',
    documents: 4,
    note: 'Medical evidence received',
  },
  {
    id: 'CLM-2024-0520-001235',
    name: 'Maria Garcia',
    ssnLast4: '7712',
    priority: 'high',
    status: 'new',
    due: [0, 17, 30],
    filedDaysAgo: 2,
    weekEndingDaysAgo: 6,
    confidence: 88,
    issue: 'Separation from employment',
    amount: 512,
    employer: 'Atlas Health Group',
    documents: 3,
    note: 'Employer response pending',
  },
  {
    id: 'CLM-2024-0519-001198',
    name: 'Robert Davis',
    ssnLast4: '3901',
    priority: 'medium',
    status: 'in_progress',
    due: [1, 12, 0],
    filedDaysAgo: 2,
    weekEndingDaysAgo: 13,
    confidence: 76,
    issue: 'Identity verification',
    amount: 438,
    employer: 'Blue Ridge Retail',
    documents: 5,
    note: 'Identity match needs review',
  },
  {
    id: 'CLM-2024-0519-001199',
    name: 'Linda Martinez',
    ssnLast4: '6678',
    priority: 'medium',
    status: 'new',
    due: [1, 15, 0],
    filedDaysAgo: 3,
    weekEndingDaysAgo: 13,
    confidence: 69,
    issue: 'Able and available',
    amount: 461,
    employer: 'Citywide Foods',
    documents: 2,
    note: 'Claimant statement received',
  },
  {
    id: 'CLM-2024-0518-001156',
    name: 'David Wilson',
    ssnLast4: '9014',
    priority: 'low',
    status: 'new',
    due: [3, 17, 0],
    filedDaysAgo: 3,
    weekEndingDaysAgo: 20,
    confidence: 60,
    issue: 'Wage discrepancy',
    amount: 395,
    employer: 'Keystone Services',
    documents: 3,
    note: 'Wage records attached',
  },
  {
    id: 'CLM-2024-0517-001141',
    name: 'Nina Patel',
    ssnLast4: '2210',
    priority: 'high',
    status: 'completed',
    due: [-1, 17, 0],
    filedDaysAgo: 4,
    weekEndingDaysAgo: 20,
    confidence: 95,
    issue: 'Refusal of work',
    amount: 503,
    employer: 'Summit Care',
    documents: 6,
    note: 'Determination issued',
    completed: [0, 11, 35],
  },
  {
    id: 'CLM-2024-0516-001103',
    name: 'Marcus Brown',
    ssnLast4: '5532',
    priority: 'medium',
    status: 'completed',
    due: [-2, 17, 0],
    filedDaysAgo: 5,
    weekEndingDaysAgo: 27,
    confidence: 84,
    issue: 'Discharge for misconduct',
    amount: 447,
    employer: 'Meridian Manufacturing',
    documents: 7,
    note: 'Determination issued',
    completed: [1, 15, 10],
  },
  {
    id: 'CLM-2024-0515-001087',
    name: 'Emily Chen',
    ssnLast4: '1189',
    priority: 'low',
    status: 'in_progress',
    due: [4, 14, 0],
    filedDaysAgo: 3,
    weekEndingDaysAgo: 27,
    confidence: 72,
    issue: 'Earnings review',
    amount: 372,
    employer: 'Harbor Tech',
    documents: 4,
    note: 'Payroll records under review',
  },
];

function band(confidence: number): QueueItemDto['confidence_band'] {
  if (confidence >= 80) return 'HIGH';
  if (confidence >= 60) return 'REVIEW';
  return 'ESCALATE';
}

/** The eight prototype claims, dated relative to `now` in `timeZone`. */
export function queueClaims(now: Date, timeZone: string): MockQueueClaim[] {
  const today = new TZDate(now, timeZone);
  const at = (days: number, hour: number, minute: number) => {
    const day = addDays(today, days);
    const local = new TZDate(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      hour,
      minute,
      timeZone,
    );
    // UTC ("…Z"), as an API would send it; TZDate's own toISOString keeps the offset.
    return new Date(local.getTime()).toISOString();
  };

  return SEEDS.map((seed) => ({
    completedAt: seed.completed
      ? at(-seed.completed[0], seed.completed[1], seed.completed[2])
      : null,
    item: {
      claim_id: seed.id,
      claimant: { id: `cl-${seed.ssnLast4}`, name: seed.name, ssn_last4: seed.ssnLast4 },
      priority: seed.priority,
      status: seed.status,
      due_at: at(seed.due[0], seed.due[1], seed.due[2]),
      filed_at: at(-seed.filedDaysAgo, 9, 0),
      filed_on_time: true,
      issue_label: seed.issue,
      benefit_week_ending: at(-seed.weekEndingDaysAgo, 12, 0),
      claim_amount: { amount: seed.amount, currency: 'USD' },
      employer_name: seed.employer,
      confidence: seed.confidence,
      confidence_band: band(seed.confidence),
      document_count: seed.documents,
      latest_note: seed.note,
      pinned: false,
    },
  }));
}
