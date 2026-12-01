// PLACEHOLDER — no documented shape (docs/06 §8, gap G9; Q14 final decision, Q24 ratings).
//
// The approved prototype's Claimant History sample (poc-reference/js/prototype-new.js 881–990),
// word for word, with the prototype's own sample rules reproduced exactly: each issue's
// decision, the conversation and document ratings and the adjudicator are derived from the week
// the same way, so every row matches the prototype. Benefit years are calendar years. The weeks
// keep the prototype's own 2022–2026 dates.
import type { ClaimantHistoryDto } from '@/types/api/claims';
import type { HistoryFilters } from '@/types/models';

type Week = ClaimantHistoryDto['weeks'][number];

const ABLE = 'ABLE';
const AVAILABLE = 'AVAILABLE';
const REFUSAL = 'REFUSAL';
const ISSUE_TYPES = [
  {
    type: ABLE,
    label: 'Able To Work',
    short_label: 'Able',
    sub_issues: ['Illness or Injury', 'Medical restriction', 'Pregnancy'],
  },
  {
    type: AVAILABLE,
    label: 'Available For Work',
    short_label: 'Available',
    sub_issues: ['Childcare', 'Transportation', 'Out of area / travel'],
  },
  {
    type: REFUSAL,
    label: 'Work Refusal',
    short_label: 'Work Refusal',
    sub_issues: ['Corona Virus Related', 'Wage / pay', 'Schedule conflict'],
  },
];

interface SampleWeek {
  readonly week: string;
  readonly denied: boolean;
  readonly issues: readonly string[];
  readonly appeal?: true;
  readonly contradiction?: true;
}
/** The prototype's weeks in its own order (the adjudicator rule uses this order). */
const WEEKS: readonly SampleWeek[] = [
  { week: '08/01/2026', denied: false, issues: [] },
  { week: '07/25/2026', denied: false, issues: [] },
  { week: '07/18/2026', denied: true, issues: [AVAILABLE] },
  { week: '07/11/2026', denied: false, issues: [] },
  { week: '07/04/2026', denied: false, issues: [ABLE] },
  { week: '06/27/2026', denied: true, issues: [REFUSAL], appeal: true },
  { week: '06/20/2026', denied: false, issues: [] },
  { week: '06/13/2026', denied: true, issues: [REFUSAL] },
  { week: '06/06/2026', denied: false, issues: [AVAILABLE], contradiction: true },
  { week: '05/30/2026', denied: true, issues: [ABLE, REFUSAL] },
  { week: '05/23/2026', denied: false, issues: [] },
  { week: '05/16/2026', denied: false, issues: [] },
  { week: '05/09/2026', denied: false, issues: [AVAILABLE] },
  { week: '05/02/2026', denied: false, issues: [] },
  { week: '04/25/2026', denied: false, issues: [] },
  { week: '04/18/2026', denied: false, issues: [] },
  { week: '04/11/2026', denied: false, issues: [] },
  { week: '06/28/2025', denied: false, issues: [] },
  { week: '12/21/2024', denied: false, issues: [AVAILABLE] },
  { week: '08/24/2024', denied: false, issues: [AVAILABLE] },
  { week: '01/20/2024', denied: true, issues: [REFUSAL], appeal: true, contradiction: true },
  { week: '08/26/2023', denied: false, issues: [ABLE, AVAILABLE] },
  { week: '04/22/2023', denied: false, issues: [] },
  { week: '11/19/2022', denied: true, issues: [ABLE] },
];
const SUBS: Record<string, readonly string[]> = {
  '07/18/2026': ['Childcare'],
  '07/04/2026': ['Illness or Injury'],
  '06/27/2026': ['Corona Virus Related'],
  '06/13/2026': ['Wage / pay'],
  '06/06/2026': ['Transportation'],
  '05/30/2026': ['Medical restriction', 'Schedule conflict'],
  '05/09/2026': ['Childcare'],
  '12/21/2024': ['Out of area / travel'],
  '08/24/2024': ['Childcare'],
  '01/20/2024': ['Wage / pay'],
  '08/26/2023': ['Illness or Injury', 'Transportation'],
  '11/19/2022': ['Illness or Injury'],
};
const DISCREPANCIES: Record<string, readonly Week['discrepancies'][number][]> = {
  '07/18/2026': ['date_discrepancy'],
  '06/27/2026': ['employer_vs_claimant'],
  '05/30/2026': ['date_discrepancy', 'missing_document'],
  '06/13/2026': ['employer_vs_claimant'],
  '08/24/2024': ['missing_document'],
};
const FINAL: Record<string, Week['final_decision']> = {
  '07/18/2026': 'decision',
  '06/27/2026': 'decision',
  '06/06/2026': 'subtype',
  '05/30/2026': 'subtype',
  '08/24/2024': 'decision',
  '01/20/2024': 'decision',
};
const ADJUDICATORS = [
  { id: 'adj-sj', name: 'Sarah Johnson' },
  { id: 'adj-mc', name: 'Michael Chen' },
  { id: 'adj-pr', name: 'Priya Raman' },
  { id: 'adj-do', name: 'David Ortiz' },
];
const CURRENT_ADJUDICATOR = 'adj-sj';

/** MM/DD/YYYY → YYYY-MM-DD. */
const iso = (mdy: string) => {
  const [m = '', d = '', y = ''] = mdy.split('/');
  return `${y}-${m}-${d}`;
};
/** The prototype's sample "hash" of a week: the sum of its characters' codes. */
const hashOf = (mdy: string) => {
  let sum = 0;
  for (let index = 0; index < mdy.length; index += 1) sum += mdy.charCodeAt(index);
  return sum;
};

/** The claim ID of a previous week (opaque; the mock opens it read-only). */
export const historyClaimId = (weekEnding: string) => `CLM-H-${weekEnding.replaceAll('-', '')}`;
/** The week ending of a previous-week claim ID, or null. */
export function historyWeekOf(claimId: string): string | null {
  const match = /^CLM-H-(\d{4})(\d{2})(\d{2})$/.exec(claimId);
  return match ? `${match[1] ?? ''}-${match[2] ?? ''}-${match[3] ?? ''}` : null;
}

function allWeeks(): Week[] {
  return WEEKS.map((sample, index) => {
    const h = hashOf(sample.week);
    const subs = SUBS[sample.week] ?? [];
    const discrepancies = [
      ...(sample.contradiction ? (['contradictory_statement'] as const) : []),
      ...(DISCREPANCIES[sample.week] ?? []),
    ];
    let documentQuality = sample.denied ? 2 + ((h >> 1) % 2) : 3 + ((h >> 1) % 3);
    if (discrepancies.includes('missing_document')) documentQuality = Math.min(documentQuality, 2);
    const adjudicator = ADJUDICATORS[(h + index) % ADJUDICATORS.length] ?? ADJUDICATORS[0];
    if (!adjudicator) throw new Error('No sample adjudicator.');
    const weekEnding = iso(sample.week);
    return {
      claim_id: historyClaimId(weekEnding),
      week_ending: weekEnding,
      benefit_year: sample.week.slice(-4),
      eligible: !sample.denied,
      // Each issue: raised → Allow, or Deny on a denied week; not raised → Not Applicable.
      issues: ISSUE_TYPES.map((issue) => {
        const raised = sample.issues.includes(issue.type);
        return {
          type: issue.type,
          sub_issue: subs.find((sub) => issue.sub_issues.includes(sub)) ?? null,
          decision: !raised ? 'not_applicable' : sample.denied ? 'deny' : 'allow',
        };
      }),
      adjudicator,
      final_decision: FINAL[sample.week] ?? 'same',
      discrepancies,
      appeal: sample.appeal ?? false,
      conversation_quality: sample.denied ? 2 + (h % 2) : 3 + (h % 3),
      document_quality: documentQuality,
    };
  });
}

const SORTS: Record<HistoryFilters['sort'], (a: Week, b: Week) => number> = {
  newest: () => 0,
  oldest: (a, b) => a.week_ending.localeCompare(b.week_ending),
  conversation_low: (a, b) => (a.conversation_quality ?? 0) - (b.conversation_quality ?? 0),
  conversation_high: (a, b) => (b.conversation_quality ?? 0) - (a.conversation_quality ?? 0),
  documents_low: (a, b) => (a.document_quality ?? 0) - (b.document_quality ?? 0),
  documents_high: (a, b) => (b.document_quality ?? 0) - (a.document_quality ?? 0),
};

/** Filters and sorts the sample as the server would (prototype 1086–1101, 1066–1075). */
export function claimantHistory(filters: HistoryFilters): ClaimantHistoryDto {
  const weeks = allWeeks();
  const has = <T>(list: readonly T[], value: T) => list.length === 0 || list.includes(value);
  const matching = weeks.filter((week) => {
    const raised = week.issues
      .filter((issue) => issue.decision !== 'not_applicable')
      .map((issue) => issue.type);
    const issuesOk =
      filters.issues.length === 0 ||
      (filters.match === 'all'
        ? filters.issues.every((type) => raised.includes(type))
        : filters.issues.some((type) => raised.includes(type)));
    return (
      has(filters.benefitYears, week.benefit_year) &&
      has(filters.weeks, week.week_ending) &&
      issuesOk &&
      (filters.subIssues.length === 0 ||
        week.issues.some(
          (issue) => issue.sub_issue !== null && filters.subIssues.includes(issue.sub_issue),
        )) &&
      (filters.decisions.length === 0 ||
        week.issues.some((issue) => filters.decisions.includes(issue.decision))) &&
      (filters.discrepancies.length === 0 ||
        filters.discrepancies.some((code) =>
          code === 'none' ? week.discrepancies.length === 0 : week.discrepancies.includes(code),
        )) &&
      has(filters.finalDecisions, week.final_decision) &&
      has(filters.adjudicators, week.adjudicator.id)
    );
  });
  const sort = SORTS[filters.sort];
  // Ties fall back to newest first.
  matching.sort((a, b) => sort(a, b) || b.week_ending.localeCompare(a.week_ending));
  const years = [2026, 2025, 2024, 2023, 2022].map((year) => ({
    key: String(year),
    starts: `${String(year)}-01-01`,
    ends: `${String(year)}-12-31`,
    current: year === 2026,
  }));
  return {
    weeks: matching,
    options: {
      benefit_years: years,
      weeks: weeks
        .map((week) => ({ week_ending: week.week_ending, benefit_year: week.benefit_year }))
        .sort((a, b) => b.week_ending.localeCompare(a.week_ending)),
      issue_types: ISSUE_TYPES.map((issue) => ({ ...issue, sub_issues: [...issue.sub_issues] })),
      adjudicators: [...ADJUDICATORS]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((adjudicator) => ({
          ...adjudicator,
          is_current: adjudicator.id === CURRENT_ADJUDICATOR,
        })),
    },
  };
}
