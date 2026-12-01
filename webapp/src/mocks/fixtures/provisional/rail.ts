// PROVISIONAL — docs/07 §1 ClaimFile.timeline and ClaimFile.evidence (gap G1: not confirmed by
// the backend).
//
// The right rail's Relevant Timeline and Document List / Evidence Gap from the approved
// prototype (poc-reference/pages/claim-file-process-new.html 846–897), word for word. The
// timeline is the prototype's own August sample, dates and "collected" times included: its
// sentences name those dates ("last day worked 07/31", "Week ending 08/08"), so it is kept
// whole (a known sample-data limit, docs/03 §6.7).
import { TZDate } from '@date-fns/tz';
import type { ClaimFileDto } from '@/types/api/claims';

const ZONE = 'America/New_York';

/** A MM/DD/YYYY date (and optional HH:mm) in the agency time zone, as an ISO instant. */
function instant(date: string, time = '12:00'): string {
  const [month = 1, day = 1, year = 2026] = date.split('/').map(Number);
  const [hour = 12, minute = 0] = time.split(':').map(Number);
  return new Date(new TZDate(year, month - 1, day, hour, minute, ZONE).getTime()).toISOString();
}

const EVENTS: readonly [
  from: string,
  to: string | null,
  text: string,
  collected: string,
  source: string,
][] = [
  [
    '07/31/2026',
    null,
    'Separated from Harbor Logistics — lack of work; last day worked 07/31',
    '10:05',
    'Employer Separation Notice',
  ],
  [
    '08/03/2026',
    null,
    'Slipped on ice outside apartment and went to the ER — reported by claimant',
    '10:12',
    'Claim conversation',
  ],
  [
    '08/04/2026',
    '08/05/2026',
    'Hospitalized for 2 days — ER admission, right wrist fracture',
    '10:15',
    'Hospital Discharge Summary',
  ],
  ['08/06/2026', null, 'Cleared to work with no restrictions', '10:18', "Doctor's Note"],
  [
    '08/06/2026',
    null,
    'Available for all scheduled shifts after discharge',
    '10:25',
    'Claim conversation',
  ],
  [
    '08/07/2026',
    null,
    'Employer response reviewed — no suitable work offered',
    '10:28',
    'Employer Response',
  ],
  [
    '08/08/2026',
    null,
    'Week ending 08/08 — claimant reported being unable to work part of the week due to injury',
    '10:02',
    'Weekly certification',
  ],
  [
    '08/09/2026',
    null,
    'Weekly certification filed and flagged for adjudicator review',
    '10:02',
    'Weekly certification',
  ],
];

export function claimTimeline(): ClaimFileDto['timeline'] {
  return EVENTS.map(([from, to, text, collected, source], index) => ({
    id: `event-${String(index + 1)}`,
    from: instant(from),
    to: to === null ? null : instant(to),
    text,
    collected_at: instant('08/09/2026', collected),
    source,
  }));
}

export function claimEvidence(): ClaimFileDto['evidence'] {
  return [
    { description: 'Hospital record', required: 1, received: 1, complete: true },
    { description: 'Employer statement', required: 1, received: 1, complete: true },
    { description: 'Childcare evidence', required: 1, received: 0, complete: false },
  ];
}
