// PLACEHOLDER — no documented shape (docs/06 §8, gap G6; Q11: the analysis endpoint and the
// policy clause lookup).
//
// The per-issue Analysis sample of the approved prototype (poc-reference/js/ai-analysis-brief.js
// 11–130), word for word, converted to the placeholder API shape: highlighted phrases become
// character ranges, the evidence chips and stances name their message or document. Message
// times are the prototype's, on the claim's filed date (R9); document dates stay as the
// prototype gives them, because their flags compare them with the sample's August dates. The sentences keep the prototype's own August dates (a known
// sample-data limit, docs/03 §6.7).
import { TZDate } from '@date-fns/tz';
import type { IssueAnalysisDto } from '@/types/api/claims';

type SourceKey = 'conv' | 'hosp' | 'doc' | 'ws' | 'emp' | 'sched' | 'empr';
type DocKey = Exclude<SourceKey, 'conv'>;
type Stance = 's' | 'c' | 'p' | 'm' | 'n';

const SOURCES: Record<
  DocKey,
  { name: string; short: string; type: IssueAnalysisDto['evidence'][number]['source']['type'] }
> = {
  hosp: { name: 'Hospital Discharge Summary', short: 'Discharge', type: 'hospital' },
  doc: { name: "Doctor's Note", short: 'Dr. note', type: 'doctor' },
  ws: { name: 'Work Search Record', short: 'Work search', type: 'work_search' },
  emp: { name: 'Employer records', short: 'Employer', type: 'employer' },
  sched: { name: 'Schedule Confirmation', short: 'Schedule', type: 'schedule' },
  empr: { name: 'Employer Response', short: 'Employer', type: 'employer' },
};
const SRC_EV: Record<DocKey, string> = {
  hosp: 'E-001',
  doc: 'E-002',
  ws: 'E-003',
  emp: 'E-004',
  sched: 'E-005',
  empr: 'E-006',
};

interface Message {
  readonly time: string;
  readonly ask: string;
  readonly text: string;
  readonly hl: readonly string[];
}
const CONV: Record<string, Message> = {
  'M-0042': {
    time: '10:15',
    ask: 'Were you physically able to work during the week ending August 8?',
    text: 'I was hospitalized Monday and Tuesday. My doctor cleared me Wednesday morning, and I was available after that.',
    hl: ['hospitalized Monday and Tuesday', 'I was available after that'],
  },
  'M-0044': {
    time: '10:15',
    ask: 'What caused you to be unable to work?',
    text: 'I slipped on ice outside my apartment, broke my right wrist, and went to the ER on 08/03.',
    hl: ['broke my right wrist', 'ER on 08/03'],
  },
  'M-0046': {
    time: '10:16',
    ask: 'Do you have medical documentation to support this?',
    text: "I can't find it right now, but I have the discharge summary. The cast comes off September 3.",
    hl: ["I can't find it right now", 'cast comes off September 3'],
  },
  'M-0048': {
    time: '10:17',
    ask: 'Are you currently able to work with any restrictions?',
    text: 'Doctor said no lifting over 10 pounds and no typing with that hand, but cleared me for light duty on 08/05.',
    hl: ['no lifting over 10 pounds and no typing', 'cleared me for light duty on 08/05'],
  },
  'M-0050': {
    time: '10:18',
    ask: 'Is there anything else about your ability to work this week?',
    text: "Honestly I wasn't able to work the entire week — not until the cast comes off.",
    hl: ['the entire week'],
  },
  'M-0052': {
    time: '10:15',
    ask: 'Were you available for work after your discharge?',
    text: 'Yes, I was available after discharge on 08/05 with no restrictions. I confirmed my schedule.',
    hl: ['available after discharge on 08/05 with no restrictions', 'I confirmed my schedule'],
  },
  'M-0054': {
    time: '10:15',
    ask: 'Did you have transportation available for all scheduled shifts?',
    text: 'Yes, I had transportation and I was ready for all shifts. No missed days after 08/05.',
    hl: ['I had transportation and I was ready for all shifts', 'No missed days after 08/05'],
  },
  'M-0056': {
    time: '10:16',
    ask: 'Did you refuse any work or miss a scheduled interview after your discharge?',
    text: 'No. I completed both required job contacts and did not turn down any work.',
    hl: ['completed both required job contacts', 'did not turn down any work'],
  },
  'M-0058': {
    time: '10:16',
    ask: 'Did you miss any scheduled interviews or trainings?',
    text: 'No, I attended everything required and was on time.',
    hl: ['attended everything required and was on time'],
  },
  'M-0060': {
    time: '10:17',
    ask: 'Can you confirm your availability for the entire week?',
    text: 'For 08/03-08/04 I was in hospital, but from 08/05 onward I was fully available.',
    hl: ['from 08/05 onward I was fully available'],
  },
  'M-0062': {
    time: '10:16',
    ask: 'Did any employer offer you suitable work this week?',
    text: "No offers were made. I applied to two places but haven't heard back yet.",
    hl: ['No offers were made', 'I applied to two places'],
  },
  'M-0064': {
    time: '10:17',
    ask: 'Have you been searching for work as required?',
    text: 'Yes, I did my two work searches and logged them in the Work Search Record.',
    hl: ['I did my two work searches'],
  },
  'M-0066': {
    time: '10:18',
    ask: 'Did your employer report any refusal?',
    text: "No, employer confirmed I didn't refuse anything.",
    hl: ["employer confirmed I didn't refuse anything"],
  },
};

interface Evidence {
  readonly src: DocKey;
  readonly file: string;
  readonly loc: string;
  /**
   * The document date, kept as the prototype gives it (MM/DD/YYYY): its flag text compares it
   * with the 08/03 injury, so it stays with the sentences' own August dates.
   */
  readonly dated?: string;
  readonly datedNote?: string;
  readonly missing?: true;
  readonly text: string;
  readonly hl?: readonly string[];
}
const EVIDENCE: Record<string, Evidence> = {
  'E-001': {
    src: 'hosp',
    file: 'Hospital Discharge Summary.pdf',
    loc: 'Page 1 · Discharge details',
    dated: '05/20/2026',
    datedNote: 'earlier than the 08/03 injury',
    text: 'Patient presented to ED on 08/03/2026 following a fall on ice. X-ray confirms distal radius fracture, right wrist. Admitted for observation; discharged 08/04/2026 in stable condition. Cast applied.',
    hl: ['08/03/2026', 'distal radius fracture, right wrist', 'discharged 08/04/2026'],
  },
  'E-002': {
    src: 'doc',
    file: "Doctor's Note.pdf",
    loc: 'Page 1 · Work status',
    dated: '05/20/2026',
    datedNote: 'earlier than the 08/03 injury',
    text: 'Patient may return to work on light duty effective 08/05/2026. Follow-up for cast removal scheduled 09/03/2026.',
    hl: ['light duty effective 08/05/2026'],
  },
  'E-003': {
    src: 'ws',
    file: 'Work Search Record',
    loc: 'Week ending 08/08/2026',
    dated: '08/09/2026',
    text: '08/06/2026 — Applied: Retail associate, Hartley Stores (no offer). 08/07/2026 — Inquiry: Front desk, Bayview Clinic (no offer).',
    hl: ['08/06/2026', '08/07/2026'],
  },
  'E-004': {
    src: 'emp',
    file: 'Employer records',
    loc: '—',
    missing: true,
    text: 'No employer response received for this claim week.',
  },
  'E-005': {
    src: 'sched',
    file: 'Schedule Confirmation.pdf',
    loc: 'Page 1 · Shift schedule',
    dated: '05/09/2026',
    text: 'Scheduled shifts for week ending 08/08/2026: Wed 08/05, Thu 08/06, Fri 08/07. Claimant confirmed all shifts; no shifts missed.',
    hl: ['Claimant confirmed all shifts', 'no shifts missed'],
  },
  'E-006': {
    src: 'empr',
    file: 'Employer Response.pdf',
    loc: 'Page 1 · Employer statement',
    dated: '05/20/2026',
    text: 'No offer of work was made to the claimant during the week ending 08/08/2026. The claimant did not refuse any work. Availability after 08/05 was not addressed.',
    hl: ['No offer of work was made', 'did not refuse any work'],
  },
};

// Sample policy text from the prototype — to be replaced by the real policy library chunks.
const POLICIES: Record<
  string,
  { title: string; chunk: string; sec: string; text: string; hl: readonly string[] }
> = {
  'POL-AB-001': {
    title: 'Able to Work',
    chunk: 'POLICY-CHUNK-AB-001-03',
    sec: '§ 3.1 General standard',
    text: 'A claimant is able to work for a week when they are physically and mentally capable of performing suitable work for the majority of the working days in that week. A temporary incapacity that ends during the week does not by itself make the claimant ineligible.',
    hl: ['majority of the working days', 'does not by itself make the claimant ineligible'],
  },
  'POL-AB-002': {
    title: 'Illness or Injury — Partial Week',
    chunk: 'POLICY-CHUNK-AB-002-01',
    sec: '§ 3.4 Partial-week incapacity',
    text: 'When illness or injury prevents work for part of a week, ability to work is measured from the date the claimant is medically released to work, including release to light or restricted duty.',
    hl: ['including release to light or restricted duty'],
  },
  'POL-AB-003': {
    title: 'Medical Restrictions & Suitable Work',
    chunk: 'POLICY-CHUNK-AB-003-02',
    sec: '§ 3.6 Restrictions',
    text: "Where a claimant has medical restrictions, the adjudicator must determine whether suitable work exists within those restrictions in the claimant's usual occupation or labor market.",
    hl: ['whether suitable work exists within those restrictions'],
  },
  'POL-AB-004': {
    title: 'Medical Documentation',
    chunk: 'POLICY-CHUNK-AB-004-01',
    sec: '§ 3.9 Evidence standard',
    text: 'Medical statements should be dated, signed by the treating provider, and cover the period in question.',
    hl: ['dated', 'cover the period in question'],
  },
  'POL-AV-001': {
    title: 'Available for Work',
    chunk: 'POLICY-CHUNK-AV-001-02',
    sec: '§ 4.1 General standard',
    text: 'A claimant is available for work when they are ready, willing and able to accept suitable work for the majority of the working days in the week, with no personal circumstances that would prevent them from accepting it.',
    hl: ['ready, willing and able to accept suitable work'],
  },
  'POL-AV-002': {
    title: 'Barriers to Availability',
    chunk: 'POLICY-CHUNK-AV-002-01',
    sec: '§ 4.3 Transportation and scheduling',
    text: 'Lack of transportation, childcare or other personal barriers that would prevent the claimant from reporting to suitable work must be considered when deciding availability.',
    hl: ['prevent the claimant from reporting to suitable work'],
  },
  'POL-AV-003': {
    title: 'Availability with Restrictions',
    chunk: 'POLICY-CHUNK-AV-003-01',
    sec: '§ 4.6 Restricted availability',
    text: 'Where a claimant limits the hours, duties or type of work they will accept, the adjudicator must determine whether a reasonable labor market exists for work within those limits.',
    hl: ['whether a reasonable labor market exists'],
  },
  'POL-WR-001': {
    title: 'Refusal of Suitable Work',
    chunk: 'POLICY-CHUNK-WR-001-02',
    sec: '§ 5.1 General standard',
    text: 'A refusal issue exists only when a bona fide offer of suitable work was made to the claimant and the claimant declined it without good cause.',
    hl: ['bona fide offer of suitable work', 'declined it without good cause'],
  },
  'POL-WR-002': {
    title: 'Work Search Requirement',
    chunk: 'POLICY-CHUNK-WR-002-01',
    sec: '§ 5.4 Weekly contacts',
    text: 'Claimants must make at least two work search contacts each week and record them in the Work Search Record.',
    hl: ['at least two work search contacts'],
  },
  'POL-WR-003': {
    title: 'Scheduled Appointments',
    chunk: 'POLICY-CHUNK-WR-003-01',
    sec: '§ 5.7 Interviews and trainings',
    text: 'Failure to attend a scheduled job interview, referral or required training without good cause may be treated as a refusal of suitable work.',
    hl: ['Failure to attend a scheduled job interview'],
  },
};

interface Fact {
  readonly ref: string;
  readonly q: string;
  readonly v: string;
  readonly status: IssueAnalysisDto['facts'][number]['status'];
  readonly conf: number;
  readonly src: readonly SourceKey[];
  /** Per-source stance: s supports, c contradicts, p partial, m missing, n not applicable. */
  readonly mx: Partial<Record<SourceKey, Stance>>;
  readonly note?: string;
  readonly conv: readonly string[];
  readonly ev: readonly string[];
  readonly pol: readonly string[];
}
interface Finding {
  readonly n: string;
  readonly id: string;
  readonly title: string;
  readonly facts: readonly string[];
  readonly lead: string;
  readonly pol: string;
  readonly ev: readonly string[];
  readonly conf: number;
  readonly reasoning: string;
}

/* The finding's lead fact is the first step of the prototype's `chain` for that finding. */
const DATA: Record<string, { confidence: number; facts: Fact[]; findings: Finding[] }> = {
  ABLE: {
    confidence: 97.75,
    facts: [
      {
        ref: 'A1',
        q: 'What made claimant unable to work',
        v: 'Slipped on ice, broke right wrist, ER visit',
        status: 'established',
        conf: 88,
        src: ['hosp', 'conv'],
        mx: { conv: 's', hosp: 's', doc: 's' },
        conv: ['M-0044'],
        ev: ['E-001'],
        pol: ['POL-AB-002'],
      },
      {
        ref: 'A2',
        q: 'Date incapacity began',
        v: '08/03/2026',
        status: 'established',
        conf: 90,
        src: ['hosp'],
        mx: { conv: 's', hosp: 's' },
        conv: ['M-0044'],
        ev: ['E-001'],
        pol: ['POL-AB-002'],
      },
      {
        ref: 'A3',
        q: 'Dates unable to work',
        v: 'Hospitalized 08/03–08/04 (2 days)',
        status: 'disputed',
        conf: 72,
        src: ['hosp', 'conv'],
        mx: { conv: 'c', hosp: 's', doc: 's', emp: 'm' },
        note: 'Claimant also said "entire week"',
        conv: ['M-0042', 'M-0050'],
        ev: ['E-001', 'E-002'],
        pol: ['POL-AB-002'],
      },
      {
        ref: 'A4',
        q: 'Medical clearance',
        v: 'Cleared for light duty on 08/05',
        status: 'established',
        conf: 88,
        src: ['doc', 'conv'],
        mx: { conv: 's', doc: 's' },
        conv: ['M-0048'],
        ev: ['E-002'],
        pol: ['POL-AB-002'],
      },
      {
        ref: 'A5',
        q: 'Medical work restrictions',
        v: 'No lifting >10 lbs, no typing (right hand)',
        status: 'partial',
        conf: 74,
        src: ['conv', 'hosp'],
        mx: { conv: 's', hosp: 'p', doc: 'c', emp: 'm' },
        note: "Doctor's note lists no restrictions",
        conv: ['M-0048'],
        ev: ['E-002'],
        pol: ['POL-AB-003'],
      },
      {
        ref: 'A6',
        q: 'Supporting medical documentation',
        v: 'Treating physician certification not provided',
        status: 'missing',
        conf: 50,
        src: [],
        mx: { conv: 'c', doc: 'p' },
        conv: ['M-0046'],
        ev: [],
        pol: ['POL-AB-004'],
      },
      {
        ref: 'A7',
        q: 'Available for work after discharge',
        v: 'Yes — all scheduled shifts from 08/05',
        status: 'established',
        conf: 85,
        src: ['conv', 'ws'],
        mx: { conv: 's', ws: 's', emp: 'm' },
        conv: ['M-0042'],
        ev: ['E-003'],
        pol: ['POL-AB-001'],
      },
    ],
    findings: [
      {
        n: '1',
        id: 'AB-1',
        title: 'Claimant was able to work for most of the claim week',
        facts: ['A3', 'A4', 'A7'],
        lead: 'A4',
        pol: 'POL-AB-001',
        ev: ['E-002', 'E-003'],
        conf: 92,
        reasoning:
          'Hospitalization covered only 08/03–08/04. The doctor released the claimant to light duty on 08/05, leaving 3 of 5 working days where the claimant could work, and the claimant made 2 work search contacts in that time. The policy treats a claimant as able to work when they are capable for the majority of working days.',
      },
      {
        n: '2',
        id: 'AB-2',
        title: 'Incapacity limited to 08/03 – 08/04',
        facts: ['A1', 'A2', 'A3'],
        lead: 'A3',
        pol: 'POL-AB-002',
        ev: ['E-001'],
        conf: 90,
        reasoning:
          'The discharge summary records admission on 08/03 and discharge on 08/04. The claimant\'s first answer matches this. A later answer ("entire week") conflicts with it and is given less weight because no document supports it.',
      },
      {
        n: '3',
        id: 'AB-3',
        title: 'Released to light duty from 08/05',
        facts: ['A4'],
        lead: 'A4',
        pol: 'POL-AB-002',
        ev: ['E-002'],
        conf: 88,
        reasoning:
          "The doctor's note gives a light-duty release effective 08/05, and the claimant said the same thing in the conversation. Under partial-week policy, ability to work is measured from this release date.",
      },
      {
        n: '4',
        id: 'AB-4',
        title: 'Restrictions may limit suitable work',
        facts: ['A5', 'A6'],
        lead: 'A5',
        pol: 'POL-AB-003',
        ev: ['E-002'],
        conf: 74,
        reasoning:
          "The claimant reports no lifting over 10 lbs and no typing, but the doctor's note lists no restrictions. The policy requires checking whether suitable work exists within any restrictions, so this finding needs the adjudicator's review.",
      },
    ],
  },
  AVAILABLE: {
    confidence: 94,
    facts: [
      {
        ref: 'V1',
        q: 'Available for work after discharge',
        v: 'Yes — from 08/05',
        status: 'established',
        conf: 92,
        src: ['conv', 'sched'],
        mx: { conv: 's', sched: 's' },
        conv: ['M-0052', 'M-0060'],
        ev: ['E-005'],
        pol: ['POL-AV-001'],
      },
      {
        ref: 'V2',
        q: 'Schedule confirmed',
        v: 'All shifts confirmed, none missed after 08/05',
        status: 'established',
        conf: 90,
        src: ['sched', 'conv'],
        mx: { conv: 's', sched: 's' },
        conv: ['M-0052', 'M-0054'],
        ev: ['E-005'],
        pol: ['POL-AV-001'],
      },
      {
        ref: 'V3',
        q: 'Transportation',
        v: 'Available for all scheduled shifts',
        status: 'partial',
        conf: 70,
        src: ['conv'],
        mx: { conv: 's' },
        note: 'Conversation only — no document',
        conv: ['M-0054'],
        ev: [],
        pol: ['POL-AV-002'],
      },
      {
        ref: 'V4',
        q: 'Restrictions affecting availability',
        v: 'None reported',
        status: 'disputed',
        conf: 68,
        src: ['conv', 'doc'],
        mx: { conv: 'c', doc: 's' },
        note: 'Claimant also reported lifting and typing restrictions',
        conv: ['M-0052', 'M-0048'],
        ev: ['E-002'],
        pol: ['POL-AV-003'],
      },
      {
        ref: 'V5',
        q: 'Employer confirmation of availability',
        v: 'Employer response does not address availability',
        status: 'missing',
        conf: 50,
        src: [],
        mx: { empr: 'p' },
        conv: [],
        ev: [],
        pol: ['POL-AV-001'],
      },
    ],
    findings: [
      {
        n: '1',
        id: 'AV-1',
        title: 'Claimant was available for work from 08/05',
        facts: ['V1', 'V2'],
        lead: 'V1',
        pol: 'POL-AV-001',
        ev: ['E-005'],
        conf: 91,
        reasoning:
          'The claimant said they were available immediately after discharge on 08/05, and the schedule confirmation shows all remaining shifts were confirmed with none missed. That covers the majority of working days in the week.',
      },
      {
        n: '2',
        id: 'AV-2',
        title: 'No barriers to reporting for work',
        facts: ['V2', 'V3'],
        lead: 'V3',
        pol: 'POL-AV-002',
        ev: ['E-005'],
        conf: 82,
        reasoning:
          "The claimant reported having transportation and being ready for all shifts, and no shifts were missed after 08/05. Transportation is supported only by the claimant's statement.",
      },
      {
        n: '3',
        id: 'AV-3',
        title: 'Restrictions need review against availability',
        facts: ['V4', 'V5'],
        lead: 'V4',
        pol: 'POL-AV-003',
        ev: ['E-002'],
        conf: 68,
        reasoning:
          'The claimant said they were available "with no restrictions", but in another answer described lifting and typing restrictions. If those limits apply, the adjudicator must check whether a labor market exists for work within them.',
      },
    ],
  },
  REFUSAL: {
    confidence: 88,
    facts: [
      {
        ref: 'R1',
        q: 'Offers of suitable work',
        v: 'None made during the claim week',
        status: 'established',
        conf: 94,
        src: ['conv', 'empr'],
        mx: { conv: 's', empr: 's' },
        conv: ['M-0062'],
        ev: ['E-006'],
        pol: ['POL-WR-001'],
      },
      {
        ref: 'R2',
        q: 'Work refused',
        v: 'None reported',
        status: 'established',
        conf: 92,
        src: ['conv', 'empr'],
        mx: { conv: 's', empr: 's' },
        conv: ['M-0056', 'M-0066'],
        ev: ['E-006'],
        pol: ['POL-WR-001'],
      },
      {
        ref: 'R3',
        q: 'Work search contacts',
        v: '2 completed (08/06, 08/07)',
        status: 'established',
        conf: 95,
        src: ['ws', 'conv'],
        mx: { conv: 's', ws: 's' },
        conv: ['M-0064', 'M-0056'],
        ev: ['E-003'],
        pol: ['POL-WR-002'],
      },
      {
        ref: 'R4',
        q: 'Required interviews and trainings',
        v: 'All attended, on time',
        status: 'partial',
        conf: 72,
        src: ['conv'],
        mx: { conv: 's' },
        note: 'Conversation only — no attendance record',
        conv: ['M-0058'],
        ev: [],
        pol: ['POL-WR-003'],
      },
    ],
    findings: [
      {
        n: '1',
        id: 'WR-1',
        title: 'No suitable work was refused',
        facts: ['R1', 'R2'],
        lead: 'R2',
        pol: 'POL-WR-001',
        ev: ['E-006'],
        conf: 94,
        reasoning:
          "No offer of work was made during the week, so no refusal issue can arise. The employer response matches the claimant's statement that no work was turned down.",
      },
      {
        n: '2',
        id: 'WR-2',
        title: 'Work search requirement met',
        facts: ['R3'],
        lead: 'R3',
        pol: 'POL-WR-002',
        ev: ['E-003'],
        conf: 95,
        reasoning:
          'The Work Search Record lists two contacts on 08/06 and 08/07, which meets the weekly requirement. The claimant described the same two contacts.',
      },
      {
        n: '3',
        id: 'WR-3',
        title: 'Attendance relies on claimant statement',
        facts: ['R4'],
        lead: 'R4',
        pol: 'POL-WR-003',
        ev: [],
        conf: 72,
        reasoning:
          "The claimant said they attended every required interview and training on time. No attendance record is on file, so this rests on the claimant's statement alone.",
      },
    ],
  },
};

/** The first occurrence of each phrase, as the prototype marks it. */
function ranges(text: string, phrases: readonly string[]) {
  return phrases.map((phrase) => {
    const start = text.indexOf(phrase);
    if (start < 0) throw new Error(`Phrase not found in the sample text: ${phrase}`);
    return { start, end: start + phrase.length };
  });
}

/** 12:00 on a MM/DD/YYYY date in the agency time zone, as an ISO instant. */
function noon(date: string, timeZone: string): string {
  const [month = 1, day = 1, year = 2026] = date.split('/').map(Number);
  return new Date(new TZDate(year, month - 1, day, 12, 0, timeZone).getTime()).toISOString();
}

const STANCES = { s: 'supports', c: 'contradicts', p: 'partial' } as const;
const isDocKey = (key: SourceKey): key is DocKey => key !== 'conv';
const unique = <T>(items: readonly T[]) => [...new Set(items)];

/** The analysis of one issue (ABLE, AVAILABLE or REFUSAL), or null for another area. */
export function issueAnalysis(
  area: string,
  filedAt: string,
  timeZone: string,
): IssueAnalysisDto | null {
  const data = DATA[area];
  if (!data) return null;
  const day = new TZDate(new Date(filedAt), timeZone);
  const at = (time: string, daysBefore = 0) => {
    const [hour = 0, minute = 0] = time.split(':').map(Number);
    const local = new TZDate(
      day.getFullYear(),
      day.getMonth(),
      day.getDate() - daysBefore,
      hour,
      minute,
      timeZone,
    );
    return new Date(local.getTime()).toISOString();
  };

  const messageIds = unique(data.facts.flatMap((fact) => fact.conv));
  const evidenceIds = unique([
    ...data.facts.flatMap((fact) => [
      ...fact.ev,
      // Documents the fact names, plus those it is weighed against (not the "missing" ones).
      ...Object.entries(fact.mx)
        .filter(([key, stance]) => isDocKey(key as SourceKey) && stance !== 'm' && stance !== 'n')
        .map(([key]) => SRC_EV[key as DocKey]),
      ...fact.src.filter(isDocKey).map((key) => SRC_EV[key]),
    ]),
    ...data.findings.flatMap((finding) => finding.ev),
  ]).sort();
  const policyIds = unique([
    ...data.facts.flatMap((fact) => fact.pol),
    ...data.findings.map((finding) => finding.pol),
  ]).sort();

  return {
    area,
    confidence: data.confidence,
    facts: data.facts.map((fact) => ({
      ref: fact.ref,
      question: fact.q,
      value: fact.v,
      status: fact.status,
      note: fact.note ?? null,
      confidence: fact.conf,
      sources: fact.src.map((key) =>
        isDocKey(key)
          ? { kind: 'document' as const, ref: SRC_EV[key] }
          : { kind: 'conversation' as const, ref: fact.conv[0] ?? 'M-0042' },
      ),
      message_ids: [...fact.conv],
      evidence_ids: [...fact.ev],
      stances: Object.entries(fact.mx).flatMap(([key, stance]) =>
        isDocKey(key as SourceKey) && (stance === 's' || stance === 'c' || stance === 'p')
          ? [{ evidence_id: SRC_EV[key as DocKey], stance: STANCES[stance] }]
          : [],
      ),
      policy_ids: [...fact.pol],
    })),
    findings: data.findings.map((finding) => ({
      id: finding.id,
      number: finding.n,
      title: finding.title,
      fact_refs: [...finding.facts],
      lead_fact_ref: finding.lead,
      policy_id: finding.pol,
      evidence_ids: [...finding.ev],
      confidence: finding.conf,
      reasoning: finding.reasoning,
    })),
    messages: messageIds.map((id) => {
      const message = CONV[id];
      if (!message) throw new Error(`Unknown sample message ${id}`);
      return {
        id,
        asked: message.ask,
        text: message.text,
        at: at(message.time),
        highlights: ranges(message.text, message.hl),
      };
    }),
    evidence: evidenceIds.map((id) => {
      const item = EVIDENCE[id];
      if (!item) throw new Error(`Unknown sample evidence ${id}`);
      return {
        id,
        source: { ...SOURCES[item.src] },
        file_name: item.file,
        location: item.loc,
        missing: item.missing ?? false,
        dated_at: item.dated === undefined ? null : noon(item.dated, timeZone),
        date_flag: item.datedNote ?? null,
        text: item.text,
        highlights: ranges(item.text, item.hl ?? []),
      };
    }),
    policies: policyIds.map((id) => {
      const policy = POLICIES[id];
      if (!policy) throw new Error(`Unknown sample policy ${id}`);
      return {
        id,
        title: policy.title,
        chunk: policy.chunk,
        section: policy.sec,
        text: policy.text,
        highlights: ranges(policy.text, policy.hl),
      };
    }),
  };
}
