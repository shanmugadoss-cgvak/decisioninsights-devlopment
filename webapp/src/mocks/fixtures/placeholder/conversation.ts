// PLACEHOLDER — no documented shape (docs/06 §8, gap G5: fact lines per answer, highlighted
// spans and sources).
//
// Paul Nader's claim conversation from the approved prototype
// (poc-reference/pages/claim-file-process-new.html 102–198), word for word: 12 questions and
// answers, 17 facts. The highlighted phrases become character ranges. Times are the
// prototype's, on the claim's filed date in the agency time zone (R9). The sentences keep the
// prototype's own August dates (a known sample-data limit, docs/03 §6.7).
import { TZDate } from '@date-fns/tz';
import type { TurnDto } from '@/types/api/claims';

type Issue = 'ABLE' | 'AVAILABLE' | 'REFUSAL';
type Source = TurnDto['facts'][number]['sources'][number];

const HDS: Source = { kind: 'document', name: 'Hospital Discharge Summary' };
const WSR: Source = { kind: 'document', name: 'Work Search Record' };
const EMPLOYER: Source = { kind: 'document', name: 'Employer Response' };
const DOCTOR: Source = { kind: 'document', name: "Doctor's Note" };
const CHAT: Source = { kind: 'conversation', name: 'Conversation' };
const CHAT_ONLY: Source = { kind: 'conversation', name: 'Conversation only' };
const NONE: Source = { kind: 'none', name: 'No document uploaded' };

const fact = (
  issue: Issue,
  label: string,
  value: string,
  sources: Source[],
  gap = false,
): TurnDto['facts'][number] => ({ issue, label, value, gap, sources });

interface Exchange {
  readonly question: string;
  readonly asked: string;
  readonly answer: string;
  readonly answered: string;
  readonly marks: readonly [phrase: string, issue: Issue][];
  readonly facts: readonly TurnDto['facts'][number][];
}

const EXCHANGES: readonly Exchange[] = [
  {
    question: 'Were you physically able to work during the week ending August 8?',
    asked: '10:14',
    answer:
      'I was hospitalized Monday and Tuesday. My doctor cleared me Wednesday morning, and I was available after that.',
    answered: '10:15',
    marks: [
      ['hospitalized Monday and Tuesday', 'ABLE'],
      ['available after that', 'AVAILABLE'],
    ],
    facts: [
      fact('ABLE', 'Dates unable to work', 'Entire week (limited 2 days)', [CHAT, HDS]),
      fact('AVAILABLE', 'Available after discharge', 'Yes, from 08/05', [CHAT, HDS]),
    ],
  },
  {
    question: 'Were you available for work after your discharge?',
    asked: '10:14',
    answer:
      'Yes, I was available after discharge on 08/05 with no restrictions. I confirmed my schedule.',
    answered: '10:15',
    marks: [['available after discharge on 08/05 with no restrictions', 'AVAILABLE']],
    facts: [fact('AVAILABLE', 'Available after discharge', 'Yes, from 08/05', [CHAT, HDS])],
  },
  {
    question: 'What caused you to be unable to work?',
    asked: '10:15',
    answer:
      'I slipped on ice outside my apartment, broke my right wrist, and went to the ER on 08/03.',
    answered: '10:15',
    marks: [
      ['slipped on ice outside my apartment, broke my right wrist', 'ABLE'],
      ['ER on 08/03', 'ABLE'],
    ],
    facts: [
      fact('ABLE', 'Cause of incapacity', 'Slipped on ice, broke right wrist, ER', [CHAT, HDS]),
      fact('ABLE', 'Incapacity began', '08/03/2026', [CHAT, HDS]),
    ],
  },
  {
    question: 'Did you have transportation available for all scheduled shifts?',
    asked: '10:15',
    answer: 'Yes, I had transportation and I was ready for all shifts. No missed days after 08/05.',
    answered: '10:15',
    marks: [['I had transportation and I was ready for all shifts', 'AVAILABLE']],
    facts: [fact('AVAILABLE', 'Transportation', 'Available', [CHAT_ONLY])],
  },
  {
    question: 'Did you refuse any work or miss a scheduled interview after your discharge?',
    asked: '10:15',
    answer: 'No. I completed both required job contacts and did not turn down any work.',
    answered: '10:16',
    marks: [
      ['completed both required job contacts', 'REFUSAL'],
      ['did not turn down any work', 'REFUSAL'],
    ],
    facts: [
      fact('REFUSAL', 'Work search contacts', '2 completed', [CHAT, WSR]),
      fact('REFUSAL', 'Work refusal', 'None reported', [CHAT, EMPLOYER]),
    ],
  },
  {
    question: 'Do you have medical documentation to support this?',
    asked: '10:16',
    answer:
      "I can't find it right now, but I have the discharge summary. The cast comes off September 3.",
    answered: '10:16',
    marks: [
      ["I can't find it right now", 'ABLE'],
      ['The cast comes off September 3', 'ABLE'],
    ],
    facts: [
      fact('ABLE', 'Medical documentation', 'Not provided', [NONE], true),
      fact('ABLE', 'Able to work now', 'Cast off Sept 3, cleared 08/05', [CHAT, DOCTOR]),
    ],
  },
  {
    question: 'Did you miss any scheduled interviews or trainings?',
    asked: '10:16',
    answer: 'No, I attended everything required and was on time.',
    answered: '10:16',
    marks: [['attended everything required and was on time', 'REFUSAL']],
    facts: [fact('REFUSAL', 'Work refusal', 'None reported', [CHAT, EMPLOYER])],
  },
  {
    question: 'Can you confirm your availability for the entire week?',
    asked: '10:16',
    answer: 'For 08/03-08/04 I was in hospital, but from 08/05 onward I was fully available.',
    answered: '10:17',
    marks: [
      ['For 08/03-08/04 I was in hospital', 'ABLE'],
      ['from 08/05 onward I was fully available', 'AVAILABLE'],
    ],
    facts: [
      fact('ABLE', 'Dates unable to work', '08/03 to 08/04', [CHAT, HDS]),
      fact('AVAILABLE', 'Available after discharge', 'Yes, from 08/05', [CHAT, HDS]),
    ],
  },
  {
    question: 'Did any employer offer you suitable work this week?',
    asked: '10:16',
    answer: "No offers were made. I applied to two places but haven't heard back yet.",
    answered: '10:16',
    marks: [['I applied to two places', 'REFUSAL']],
    facts: [fact('REFUSAL', 'Work search contacts', '2 completed', [CHAT, WSR])],
  },
  {
    question: 'Are you currently able to work with any restrictions?',
    asked: '10:17',
    answer:
      'Doctor said no lifting over 10 pounds and no typing with that hand, but cleared me for light duty on 08/05.',
    answered: '10:17',
    marks: [
      ['no lifting over 10 pounds and no typing with that hand', 'ABLE'],
      ['cleared me for light duty on 08/05', 'ABLE'],
    ],
    facts: [
      fact('ABLE', 'Medical work restrictions', 'No lifting over 10 lbs, no typing', [CHAT, HDS]),
    ],
  },
  {
    question: 'Have you been searching for work as required?',
    asked: '10:17',
    answer: 'Yes, I did my two work searches and logged them in the Work Search Record.',
    answered: '10:17',
    marks: [['I did my two work searches', 'REFUSAL']],
    facts: [fact('REFUSAL', 'Work search contacts', '2 completed', [CHAT, WSR])],
  },
  {
    question: 'Did your employer report any refusal?',
    asked: '10:17',
    answer: "No, employer confirmed I didn't refuse anything.",
    answered: '10:18',
    marks: [["employer confirmed I didn't refuse anything", 'REFUSAL']],
    facts: [fact('REFUSAL', 'Work refusal', 'None reported', [CHAT, EMPLOYER])],
  },
];

/** The character ranges of the highlighted phrases. */
function ranges(text: string, marks: Exchange['marks']): TurnDto['highlights'] {
  return marks.map(([phrase, issue]) => {
    const start = text.indexOf(phrase);
    if (start < 0) throw new Error(`Phrase not found in the sample answer: ${phrase}`);
    return { start, end: start + phrase.length, issue };
  });
}

/** The 12 exchanges, timed on the claim's filed date in `timeZone`. */
export function conversation(filedAt: string, timeZone: string): TurnDto[] {
  const day = new TZDate(new Date(filedAt), timeZone);
  const at = (time: string) => {
    const [hour = 0, minute = 0] = time.split(':').map(Number);
    const local = new TZDate(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      hour,
      minute,
      timeZone,
    );
    return new Date(local.getTime()).toISOString();
  };
  return EXCHANGES.flatMap((exchange, index) => [
    {
      id: `q${String(index + 1)}`,
      sender: 'assistant' as const,
      text: exchange.question,
      at: at(exchange.asked),
      highlights: [],
      facts: [],
    },
    {
      id: `a${String(index + 1)}`,
      sender: 'claimant' as const,
      text: exchange.answer,
      at: at(exchange.answered),
      highlights: ranges(exchange.answer, exchange.marks),
      facts: [...exchange.facts],
    },
  ]);
}
