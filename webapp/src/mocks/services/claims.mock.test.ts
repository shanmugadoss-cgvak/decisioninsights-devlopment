import { afterEach, describe, expect, it } from 'vitest';
import { setMockScenario } from '../scenario';
import { EMPTY_FILTERS } from '@/features/claim-file/history/historyRules';
import { callBackDeadline } from '../fixtures/provisional/reflection';
import { createMockClaimsService } from './claims.mock';
import { createMockQueueService } from './queue.mock';
import { createMockQueueStore } from '../store';

const NOW = new Date('2026-09-04T14:00:00Z');
const service = () =>
  createMockClaimsService({ latencyMs: 0, now: () => NOW, timeZone: 'America/New_York' });
const PAUL = 'CLM-2024-0520-001234';
const MARIA = 'CLM-2024-0520-001235';

afterEach(() => {
  setMockScenario('');
});

describe('mock claims server', () => {
  it("opens Paul Nader's sample for every Dashboard claim, with his Dashboard dates", async () => {
    const claims = service();
    const paul = await claims.get(PAUL);
    const maria = await claims.get(MARIA);
    expect(paul.claimantName).toBe('Paul Nader');
    expect(maria.claimantName).toBe('Paul Nader');
    expect(maria.claimId).toBe(MARIA);
    // Week ending six days ago and filed yesterday, as on the Dashboard row.
    expect(paul.weekEnding).toBe('2026-08-29T16:00:00.000Z');
    expect(paul.filedAt).toBe('2026-09-03T13:00:00.000Z');
    expect(paul.readiness.overallPercent).toBe(76);
  });

  it('serves the conversation, the documents and the conclusion', async () => {
    const claims = service();
    const turns = await claims.getConversation(PAUL);
    expect(turns.filter((turn) => turn.sender === 'claimant')).toHaveLength(12);
    expect((await claims.listDocuments(PAUL)).map((document) => document.fileName)).toEqual([
      'Hospital Discharge Summary.pdf',
      "Doctor's Note.pdf",
      'Conversation Transcript.pdf',
      'Schedule Confirmation.pdf',
      'Work Search Record.png',
      'Employer Response.pdf',
    ]);
    const claim = await claims.get(PAUL);
    expect(claim.conclusion.paragraphs).toHaveLength(2);
    expect(claim.conclusion.headline).toMatch(/^Based on the collected facts/);
    setMockScenario('conversation-error');
    await expect(claims.getConversation(PAUL)).rejects.toMatchObject({ kind: 'server' });
  });

  it('serves the document files, and fails for document-error or an unknown document', async () => {
    const claims = service();
    const file = await claims.getDocumentContent(PAUL, 'doc-hds');
    expect(file.type).toBe('application/pdf');
    expect(new TextDecoder().decode(new Uint8Array(await file.arrayBuffer()))).toMatch(/^%PDF-/);
    expect((await claims.getDocumentContent(PAUL, 'doc-work-search')).type).toBe('image/png');
    await expect(claims.getDocumentContent(PAUL, 'doc-unknown')).rejects.toMatchObject({
      kind: 'not_found',
    });
    setMockScenario('document-error');
    await expect(claims.getDocumentContent(PAUL, 'doc-hds')).rejects.toMatchObject({
      kind: 'server',
    });
  });

  it('serves the three issues of the prototype', async () => {
    const claim = await service().get(PAUL);
    expect(claim.issues.map((issue) => [issue.area, issue.shortLabel, issue.facts.length])).toEqual(
      [
        ['ABLE', 'Able', 6],
        ['AVAILABLE', 'Available', 2],
        ['REFUSAL', 'Work Refusal', 2],
      ],
    );
    expect(claim.issues[0]?.facts.find((fact) => fact.answer === null)).toMatchObject({
      status: 'NOT_PROVIDED',
      evidence: 'N/A',
      confidence: 50,
    });
    expect(claim.issues[0]?.conclusion.keyFindings).toHaveLength(4);
  });

  it('saves notes per claim, newest first, trimmed and up to 500 characters', async () => {
    const claims = service();
    expect(await claims.listNotes(PAUL)).toEqual([]);
    await claims.addNote(PAUL, { tag: 'ABLE', text: '  First  ' });
    const second = await claims.addNote(PAUL, { tag: 'AVAILABLE', text: 'Second' });
    expect(second).toEqual({
      id: 'note-2',
      tag: 'AVAILABLE',
      text: 'Second',
      authorName: 'Sarah Johnson',
      authorInitials: 'SJ',
      createdAt: NOW.toISOString(),
    });
    expect((await claims.listNotes(PAUL)).map((note) => note.text)).toEqual(['Second', 'First']);
    expect(await claims.listNotes(MARIA)).toEqual([]);
    await claims.addNote(PAUL, { tag: 'ABLE', text: 'a'.repeat(500) });
    await expect(claims.addNote(PAUL, { tag: 'ABLE', text: 'a'.repeat(501) })).rejects.toThrow();
    await expect(claims.addNote(PAUL, { tag: 'ABLE', text: '   ' })).rejects.toThrow();
    setMockScenario('note-save-fails');
    await expect(claims.addNote(PAUL, { tag: 'ABLE', text: 'x' })).rejects.toMatchObject({
      kind: 'server',
    });
  });

  it('serves each issue analysis of the prototype (PLACEHOLDER, G6)', async () => {
    const claims = service();
    const able = await claims.getAnalysis(PAUL, 'ABLE');
    expect(able.confidence).toBe(97.75);
    expect(able.facts.map((fact) => fact.ref)).toEqual(['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7']);
    expect(able.findings.map((finding) => finding.id)).toEqual(['AB-1', 'AB-2', 'AB-3', 'AB-4']);
    expect(able.policies.map((policy) => policy.id)).toEqual([
      'POL-AB-001',
      'POL-AB-002',
      'POL-AB-003',
      'POL-AB-004',
    ]);
    // Only documents a fact names or is weighed against; "missing" stances add none.
    expect(able.evidence.map((item) => item.id)).toEqual(['E-001', 'E-002', 'E-003']);
    // Every highlight points at its phrase.
    const message = able.messages.find((item) => item.id === 'M-0048');
    expect(message?.highlights.map(({ start, end }) => message.text.slice(start, end))).toEqual([
      'no lifting over 10 pounds and no typing',
      'cleared me for light duty on 08/05',
    ]);
    // Message times on the claim's filed date; document dates as the prototype gives them.
    expect(message?.at).toBe('2026-09-03T14:17:00.000Z');
    expect(able.evidence[0]).toMatchObject({
      datedAt: '2026-05-20T16:00:00.000Z',
      dateFlag: 'earlier than the 08/03 injury',
    });
    expect((await claims.getAnalysis(PAUL, 'AVAILABLE')).facts).toHaveLength(5);
    expect((await claims.getAnalysis(PAUL, 'REFUSAL')).findings).toHaveLength(3);
    await expect(claims.getAnalysis(PAUL, 'OTHER')).rejects.toMatchObject({ kind: 'not_found' });
    setMockScenario('analysis-error');
    await expect(claims.getAnalysis(PAUL, 'ABLE')).rejects.toMatchObject({ kind: 'server' });
  });

  it('serves the rail timeline and evidence of the prototype (PROVISIONAL)', async () => {
    const claim = await service().get(PAUL);
    expect(claim.timeline).toHaveLength(8);
    expect(claim.timeline[2]).toEqual({
      id: 'event-3',
      from: '2026-08-04T16:00:00.000Z',
      to: '2026-08-05T16:00:00.000Z',
      text: 'Hospitalized for 2 days — ER admission, right wrist fracture',
      collectedAt: '2026-08-09T14:15:00.000Z',
      source: 'Hospital Discharge Summary',
    });
    expect(claim.evidence.map((row) => [row.description, row.received, row.complete])).toEqual([
      ['Hospital record', 1, true],
      ['Employer statement', 1, true],
      ['Childcare evidence', 0, false],
    ]);
  });

  it('serves the reflection questions for each scenario (answers PLACEHOLDER, G10)', async () => {
    expect((await service().getReflection(PAUL)).suggested.map((q) => q.text)).toEqual([
      'Was Paul available after discharge?',
      'Did Paul refuse suitable work?',
    ]);
    setMockScenario('reflection-received');
    const received = await service().getReflection(PAUL);
    expect(received.rounds[0]?.questions[0]?.answer).toEqual({
      text: 'Yes, available after discharge on 08/05 with no restrictions.',
      at: '2026-09-04T13:30:00.000Z',
      by: 'Paul Nader',
      onBehalfOf: null,
      source: 'claimant',
      documents: ['Discharge clearance note'],
    });
    setMockScenario('reflection-handled');
    const handled = await service().getReflection(PAUL);
    expect(handled).toMatchObject({
      status: 'handled',
      locked: false,
      howProceeded: 'called_claimant',
    });
    expect(handled.rounds[0]?.questions[1]?.answer).toMatchObject({
      source: 'call',
      onBehalfOf: 'Sarah Johnson',
      documents: [],
    });
    setMockScenario('reflection-skipped');
    expect(await service().getReflection(PAUL)).toMatchObject({
      status: 'proceeded',
      rounds: [],
      howProceeded: 'skipped',
    });
  });

  it('serves the claimant history of the prototype (PLACEHOLDER, G9)', async () => {
    const claims = service();
    const all = await claims.getHistory('cl-4821', EMPTY_FILTERS);
    expect(all.weeks).toHaveLength(24);
    expect(all.options.benefitYears.map((year) => [year.key, year.current])).toEqual([
      ['2026', true],
      ['2025', false],
      ['2024', false],
      ['2023', false],
      ['2022', false],
    ]);
    expect(all.options.adjudicators.find((item) => item.isCurrent)?.name).toBe('Sarah Johnson');
    // The first five weeks as in the design screenshot (29-history-drawer).
    expect(
      all.weeks
        .slice(0, 5)
        .map((week) => [
          week.weekEnding,
          week.adjudicator.name,
          week.finalDecision,
          week.conversationQuality,
          week.documentQuality,
        ]),
    ).toEqual([
      ['2026-08-01', 'Michael Chen', 'same', 5, 5],
      ['2026-07-25', 'David Ortiz', 'same', 4, 5],
      ['2026-07-18', 'Priya Raman', 'decision', 2, 2],
      ['2026-07-11', 'Sarah Johnson', 'same', 5, 5],
      ['2026-07-04', 'David Ortiz', 'same', 4, 3],
    ]);
    expect(all.weeks[2]?.issues).toEqual([
      { type: 'ABLE', subIssue: null, decision: 'not_applicable' },
      { type: 'AVAILABLE', subIssue: 'Childcare', decision: 'deny' },
      { type: 'REFUSAL', subIssue: null, decision: 'not_applicable' },
    ]);
  });

  it.each([
    ['Match All', { issues: ['ABLE', 'REFUSAL'], match: 'all' as const }, ['2026-05-30']],
    ['a sub-issue', { subIssues: ['Childcare'] }, ['2026-07-18', '2026-05-09', '2024-08-24']],
    ['Final Decision', { finalDecisions: ['subtype' as const] }, ['2026-06-06', '2026-05-30']],
    [
      'the default view and Deny',
      {
        benefitYears: ['2026'],
        weeks: ['2026-08-01', '2026-07-25', '2026-07-18', '2026-07-11', '2026-07-04'],
        decisions: ['deny' as const],
      },
      ['2026-07-18'],
    ],
  ])('filters by %s', async (_name, filters, weeks) => {
    const history = await service().getHistory('cl-4821', { ...EMPTY_FILTERS, ...filters });
    expect(history.weeks.map((week) => week.weekEnding)).toEqual(weeks);
  });

  it('filters by Match Any, discrepancy, adjudicator, and sorts', async () => {
    const claims = service();
    const get = (filters: Partial<typeof EMPTY_FILTERS>) =>
      claims.getHistory('cl-4821', { ...EMPTY_FILTERS, ...filters });
    expect((await get({ issues: ['ABLE', 'REFUSAL'] })).weeks).toHaveLength(7);
    expect((await get({ discrepancies: ['none'] })).weeks).toHaveLength(17);
    expect(
      (await get({ discrepancies: ['missing_document'] })).weeks.every((week) =>
        week.discrepancies.includes('missing_document'),
      ),
    ).toBe(true);
    const sarah = (await get({ adjudicators: ['adj-sj'] })).weeks;
    expect(sarah.length).toBeGreaterThan(0);
    expect(sarah.every((week) => week.adjudicator.name === 'Sarah Johnson')).toBe(true);
    expect((await get({ sort: 'oldest' })).weeks[0]?.weekEnding).toBe('2022-11-19');
    const low = (await get({ sort: 'conversation_low' })).weeks.map(
      (week) => week.conversationQuality ?? 0,
    );
    expect(low).toEqual([...low].sort((a, b) => a - b));
    const high = (await get({ sort: 'documents_high' })).weeks.map(
      (week) => week.documentQuality ?? 0,
    );
    expect(high).toEqual([...high].sort((a, b) => b - a));
  });

  it('opens a previous week read-only, and fails for an unknown claimant or history-error', async () => {
    const claims = service();
    const previous = await claims.get('CLM-H-20260718');
    expect(previous).toMatchObject({ readOnly: true, claimantName: 'Paul Nader' });
    expect(previous.weekEnding).toBe('2026-07-18T16:00:00.000Z');
    expect(await claims.listFlags('CLM-H-20260718')).toHaveLength(4);
    await expect(claims.getHistory('cl-0000', EMPTY_FILTERS)).rejects.toMatchObject({
      kind: 'not_found',
    });
    setMockScenario('history-error');
    await expect(claims.getHistory('cl-4821', EMPTY_FILTERS)).rejects.toMatchObject({
      kind: 'server',
    });
  });

  it('answers 404 for an unknown claim', async () => {
    await expect(service().get('CLM-unknown')).rejects.toMatchObject({ kind: 'not_found' });
  });

  it('resolves a flag once, then answers 409', async () => {
    const claims = service();
    const saved = await claims.resolveFlag(PAUL, 'childcare', {
      outcome: 'resolved',
      note: 'Letter requested',
    });
    expect(saved).toMatchObject({
      state: 'resolved',
      resolution: { note: 'Letter requested', byInitials: 'SJ', at: NOW.toISOString() },
    });
    expect((await claims.listFlags(PAUL)).find((flag) => flag.id === 'childcare')?.state).toBe(
      'resolved',
    );
    // Each claim keeps its own flags.
    expect((await claims.listFlags(MARIA)).every((flag) => flag.state === 'open')).toBe(true);
    await expect(
      claims.resolveFlag(PAUL, 'childcare', { outcome: 'no_resolution_needed' }),
    ).rejects.toMatchObject({ kind: 'conflict' });
    await expect(claims.resolveFlag(PAUL, 'nope', { outcome: 'resolved' })).rejects.toMatchObject({
      kind: 'not_found',
    });
  });

  it.each([
    ['', { status: 'need_review', locked: true, lastAudit: null }],
    [
      'reflection-sent',
      {
        status: 'sent',
        locked: true,
        lastAudit: { action: 'sent', at: '2026-09-04T12:00:00.000Z' },
      },
    ],
    [
      'reflection-received',
      {
        status: 'received',
        locked: false,
        lastAudit: { action: 'received', at: '2026-09-04T13:30:00.000Z' },
      },
    ],
  ] as const)('scenario "%s" sets the reflection state', async (scenario, expected) => {
    setMockScenario(scenario);
    expect(await service().getReflection(PAUL)).toMatchObject(expected);
  });

  it('fails with the claim-error, flag-resolve-fails and session-expired scenarios', async () => {
    setMockScenario('claim-error');
    await expect(service().get(PAUL)).rejects.toMatchObject({ kind: 'server' });
    setMockScenario('flag-resolve-fails');
    await expect(
      service().resolveFlag(PAUL, 'date', { outcome: 'resolved' }),
    ).rejects.toMatchObject({ kind: 'server' });
    setMockScenario('session-expired');
    await expect(service().listFlags(PAUL)).rejects.toMatchObject({ kind: 'unauthenticated' });
  });
});

describe('mock reflection server (docs/06 §4.5; docs/03 §9)', () => {
  /** A service with a clock the test moves, and the claimant answering a minute after Send. */
  function clocked(replyMs = 60_000) {
    let now = NOW.getTime();
    const claims = createMockClaimsService({
      latencyMs: 0,
      now: () => new Date(now),
      timeZone: 'America/New_York',
      reflectionReplyMs: replyMs,
    });
    return {
      claims,
      advance: (ms: number) => {
        now += ms;
      },
    };
  }

  it('adds and removes a question, sends, and the claimant answers a minute later', async () => {
    const { claims, advance } = clocked();
    expect((await claims.getReflection(PAUL)).status).toBe('need_review');
    const added = await claims.addQuestion(PAUL, '  Did you look for work?  ');
    expect(added).toMatchObject({ text: 'Did you look for work?', origin: 'adjudicator' });
    // An AI question can't be removed; an added one can.
    await expect(claims.removeQuestion(PAUL, 'rq-1')).rejects.toMatchObject({ kind: 'conflict' });
    await claims.removeQuestion(PAUL, added.id);
    await expect(claims.removeQuestion(PAUL, added.id)).rejects.toMatchObject({
      kind: 'not_found',
    });

    const sent = await claims.sendQuestions(PAUL, ['rq-1']);
    expect(sent).toMatchObject({ status: 'sent', locked: true, currentRound: 1 });
    expect(sent.lastAudit).toEqual({ action: 'sent', at: NOW.toISOString() });
    // 48 hours to answer.
    expect(Date.parse(sent.deadlineAt ?? '') - NOW.getTime()).toBe(48 * 3_600_000);
    expect(sent.rounds[0]?.questions.map((item) => [item.id, item.state])).toEqual([
      ['rq-1', 'sent'],
    ]);
    expect(sent.suggested.map((item) => item.id)).toEqual(['rq-2']);
    // Nothing more can be sent, added or skipped while the questions are out.
    await expect(claims.sendQuestions(PAUL, ['rq-2'])).rejects.toMatchObject({ kind: 'conflict' });
    await expect(claims.proceedWithout(PAUL)).rejects.toMatchObject({ kind: 'conflict' });

    advance(59_000);
    expect((await claims.getReflection(PAUL)).status).toBe('sent');
    advance(1_000);
    const received = await claims.getReflection(PAUL);
    expect(received).toMatchObject({
      status: 'received',
      locked: false,
      howProceeded: 'sent_to_claimant',
      responsesViewed: false,
    });
    expect(received.rounds[0]?.questions[0]?.answer).toMatchObject({
      text: 'Yes, available after discharge on 08/05 with no restrictions.',
      by: 'Paul Nader',
      source: 'claimant',
    });
    await claims.markResponsesViewed(PAUL);
    expect((await claims.getReflection(PAUL)).responsesViewed).toBe(true);
  });

  it('closes the request when the deadline passes with no reply (N10)', async () => {
    const { claims, advance } = clocked(0);
    await claims.sendQuestions(PAUL, ['rq-1', 'rq-2']);
    advance(48 * 3_600_000 - 1);
    expect((await claims.getReflection(PAUL)).status).toBe('sent');
    advance(1);
    expect(await claims.getReflection(PAUL)).toMatchObject({
      status: 'closed',
      locked: false,
      closeReason: 'deadline',
      howProceeded: 'no_reply',
      lastAudit: { action: 'closed_deadline' },
    });
    setMockScenario('reflection-deadline-passed');
    expect((await service().getReflection(PAUL)).status).toBe('closed');
  });

  it('skips the questions (N9); refuses sends that break the rules', async () => {
    const claims = service();
    await expect(claims.sendQuestions(PAUL, ['rq-unknown'])).rejects.toMatchObject({
      kind: 'validation',
    });
    expect(await claims.proceedWithout(PAUL)).toMatchObject({
      status: 'proceeded',
      locked: false,
      howProceeded: 'skipped',
      lastAudit: { action: 'proceeded' },
    });
    await expect(claims.addQuestion(PAUL, 'Late question')).rejects.toMatchObject({
      kind: 'conflict',
    });
  });

  it('starts from each scenario and fails on the error scenarios', async () => {
    setMockScenario('reflection-no-questions');
    const empty = service();
    expect(await empty.getReflection(PAUL)).toMatchObject({
      status: 'no_questions',
      suggested: [],
    });
    // Adding a question opens the step.
    await empty.addQuestion(PAUL, 'Anything else?');
    expect((await empty.getReflection(PAUL)).status).toBe('need_review');
    setMockScenario('reflection-error');
    await expect(service().getReflection(PAUL)).rejects.toMatchObject({ kind: 'server' });
    setMockScenario('reflection-save-fails');
    const failing = service();
    expect((await failing.getReflection(PAUL)).status).toBe('need_review');
    await expect(failing.sendQuestions(PAUL, ['rq-1'])).rejects.toMatchObject({ kind: 'server' });
    await expect(failing.proceedWithout(PAUL)).rejects.toMatchObject({ kind: 'server' });
  });

  it('counts the call-back window in business days from the next 12 AM (Q5 working answer)', () => {
    const zone = 'America/New_York';
    const end = (iso: string) => callBackDeadline(new Date(iso), zone).toISOString();
    // Thursday 10/15 → Tuesday 10/20, 12 AM (Friday and Monday count).
    expect(end('2026-10-15T15:00:00Z')).toBe('2026-10-20T04:00:00.000Z');
    // Tuesday 10/27 → Friday 10/30, 12 AM.
    expect(end('2026-10-27T15:00:00Z')).toBe('2026-10-30T04:00:00.000Z');
    // Saturday 10/17 → Wednesday 10/21, 12 AM: the weekend does not count.
    expect(end('2026-10-17T15:00:00Z')).toBe('2026-10-21T04:00:00.000Z');
    // Late on Tuesday in New York is still Tuesday (it is already Wednesday in UTC).
    expect(end('2026-10-28T02:00:00Z')).toBe('2026-10-30T04:00:00.000Z');
  });

  it('logs unanswered calls up to the limit; the window stays as the first call set it (N7)', async () => {
    const { claims, advance } = clocked();
    const before = await claims.getReflection(PAUL);
    // The deadline the next call would set comes from the server (G10).
    expect(before).toMatchObject({
      callBackBy: '2026-09-09T04:00:00.000Z',
      callWindowEndsAt: null,
      maxCallAttempts: 2,
    });
    const first = await claims.logContactAttempt(PAUL, { note: '  Voicemail on mobile.  ' });
    expect(first).toMatchObject({
      status: 'need_review',
      locked: true,
      callWindowEndsAt: '2026-09-09T04:00:00.000Z',
      callBackBy: '2026-09-09T04:00:00.000Z',
      lastAudit: { action: 'contact_attempt', at: NOW.toISOString() },
      contactAttempts: [
        { type: 'call', outcome: 'no_answer', messageLeft: true, note: 'Voicemail on mobile.' },
      ],
    });
    advance(24 * 3_600_000);
    const second = await claims.logContactAttempt(PAUL, { note: '' });
    expect(second.callWindowEndsAt).toBe('2026-09-09T04:00:00.000Z');
    expect(second.contactAttempts.map((item) => item.note)).toEqual(['Voicemail on mobile.', null]);
    await expect(claims.logContactAttempt(PAUL, { note: '' })).rejects.toMatchObject({
      kind: 'conflict',
    });

    // The window ends with no contact: the next read finds the step closed, unlocked.
    advance(Date.parse('2026-09-09T04:00:00Z') - NOW.getTime() - 24 * 3_600_000 - 1);
    expect((await claims.getReflection(PAUL)).status).toBe('need_review');
    advance(1);
    expect(await claims.getReflection(PAUL)).toMatchObject({
      status: 'closed',
      locked: false,
      closeReason: 'call_window',
      howProceeded: 'no_contact',
      callBackBy: null,
      lastAudit: { action: 'closed_call_window', at: '2026-09-09T04:00:00.000Z' },
    });
    setMockScenario('reflection-call-window-passed');
    expect((await service().getReflection(PAUL)).closeReason).toBe('call_window');
  });

  it('saves the answers given on a call as a phone round (N6)', async () => {
    const claims = service();
    await claims.logContactAttempt(PAUL, { note: '' });
    await expect(
      claims.saveCallAnswers(PAUL, [{ questionId: 'rq-unknown', answer: 'Yes' }]),
    ).rejects.toMatchObject({ kind: 'validation' });
    const handled = await claims.saveCallAnswers(PAUL, [
      { questionId: 'rq-2', answer: ' No, he did not refuse work. ' },
    ]);
    expect(handled).toMatchObject({
      status: 'handled',
      locked: false,
      howProceeded: 'called_claimant',
      responsesViewed: true,
      callWindowEndsAt: null,
      callBackBy: null,
      currentRound: 1,
      lastAudit: { action: 'handled', at: NOW.toISOString() },
    });
    expect(handled.suggested.map((item) => item.id)).toEqual(['rq-1']);
    expect(handled.rounds[0]).toMatchObject({ round: 1, channel: 'phone' });
    expect(handled.rounds[0]?.questions[0]).toMatchObject({
      id: 'rq-2',
      state: 'answered',
      answer: {
        text: 'No, he did not refuse work.',
        by: 'Paul Nader',
        onBehalfOf: 'Sarah Johnson',
        source: 'call',
      },
    });
    expect(handled.contactAttempts.map((item) => item.outcome)).toEqual(['no_answer', 'answered']);
    // The step is resolved: no more calls.
    await expect(claims.logContactAttempt(PAUL, { note: '' })).rejects.toMatchObject({
      kind: 'conflict',
    });
  });

  it('starts the 48-hour deadline from the send time after missed calls (N8)', async () => {
    setMockScenario('reflection-call-limit');
    const { claims } = clocked(0);
    const limit = await claims.getReflection(PAUL);
    expect(limit.contactAttempts).toHaveLength(2);
    expect(limit.callWindowEndsAt).not.toBeNull();
    await expect(claims.logContactAttempt(PAUL, { note: '' })).rejects.toMatchObject({
      kind: 'conflict',
    });
    const sent = await claims.sendQuestions(PAUL, ['rq-1']);
    expect(sent).toMatchObject({ status: 'sent', callWindowEndsAt: null, callBackBy: null });
    expect(Date.parse(sent.deadlineAt ?? '') - NOW.getTime()).toBe(48 * 3_600_000);
    // The calls stay on the record.
    expect(sent.contactAttempts).toHaveLength(2);
  });

  it('starts from the call scenarios and fails on reflection-save-fails', async () => {
    setMockScenario('reflection-call-logged');
    const logged = await service().getReflection(PAUL);
    expect(logged.contactAttempts).toHaveLength(1);
    expect(logged.callWindowEndsAt).toBe(logged.callBackBy);
    setMockScenario('reflection-save-fails');
    const failing = service();
    await expect(failing.logContactAttempt(PAUL, { note: '' })).rejects.toMatchObject({
      kind: 'server',
    });
    await expect(
      failing.saveCallAnswers(PAUL, [{ questionId: 'rq-1', answer: 'Yes' }]),
    ).rejects.toMatchObject({ kind: 'server' });
  });
});

describe('mock decision server (docs/06 §4.6, PLACEHOLDER G7; docs/03 §10)', () => {
  const EDIT = {
    acceptSubtype: true,
    acceptDecision: true,
    subtype: null,
    decision: null,
    yourReasoning: '',
    determinationText: 'Edited text',
  };

  /** A service whose decision is unlocked (the questions were skipped). */
  async function unlocked() {
    const claims = service();
    await claims.proceedWithout(PAUL);
    return claims;
  }

  it('creates the draft with both boxes ticked and the AI text', async () => {
    const draft = await service().getDecision(PAUL);
    expect(draft.version).toBe('1');
    expect(draft.issues.map((issue) => issue.area)).toEqual(['ABLE', 'AVAILABLE', 'REFUSAL']);
    const able = draft.issues[0];
    expect(able).toMatchObject({
      acceptSubtype: true,
      acceptDecision: true,
      submittedAt: null,
      outcome: null,
      reasoningAccepted: false,
    });
    expect(able?.determinationText).toBe(able?.aiDeterminationText);
    expect(able?.subtypeOptions.map((option) => option.label)).toContain('Medical restriction');
  });

  it('refuses every write while the decision is locked (N12)', async () => {
    const claims = service();
    await expect(claims.saveIssueDraft(PAUL, 'ABLE', EDIT, '1')).rejects.toMatchObject({
      kind: 'conflict',
    });
    await expect(claims.submitIssue(PAUL, 'ABLE', '1')).rejects.toMatchObject({
      kind: 'conflict',
    });
    await expect(claims.acceptReasoning(PAUL, 'ABLE')).rejects.toMatchObject({
      kind: 'conflict',
    });
  });

  it('saves with the current version only, raising it each time (N13)', async () => {
    const claims = await unlocked();
    const saved = await claims.saveIssueDraft(PAUL, 'ABLE', EDIT, '1');
    expect(saved.version).toBe('2');
    expect(saved.issues[0]?.determinationText).toBe('Edited text');
    await expect(claims.saveIssueDraft(PAUL, 'ABLE', EDIT, '1')).rejects.toMatchObject({
      kind: 'precondition_failed',
    });
    await expect(
      claims.saveIssueDraft(
        PAUL,
        'ABLE',
        { ...EDIT, acceptSubtype: false, subtype: { code: 77, label: 'x' } },
        '2',
      ),
    ).rejects.toMatchObject({ kind: 'validation' });
  });

  it('submits the AI decision, or an override with reasoning; refuses an incomplete one', async () => {
    const claims = await unlocked();
    const accepted = await claims.submitIssue(PAUL, 'ABLE', '1');
    expect(accepted.issues[0]).toMatchObject({
      submittedAt: NOW.toISOString(),
      outcome: 'denied',
      override: false,
    });
    // The claim the Overview reads now has the issue decided.
    expect((await claims.get(PAUL)).issues[0]?.decision).toBe('denied');
    await expect(claims.submitIssue(PAUL, 'ABLE', accepted.version)).rejects.toMatchObject({
      kind: 'conflict',
    });

    const override = { ...EDIT, acceptDecision: false, decision: 'deny' as const };
    const noReason = await claims.saveIssueDraft(PAUL, 'AVAILABLE', override, accepted.version);
    await expect(claims.submitIssue(PAUL, 'AVAILABLE', noReason.version)).rejects.toMatchObject({
      kind: 'validation',
    });
    const withReason = await claims.saveIssueDraft(
      PAUL,
      'AVAILABLE',
      { ...override, yourReasoning: 'Childcare covered.' },
      noReason.version,
    );
    const submitted = await claims.submitIssue(PAUL, 'AVAILABLE', withReason.version);
    expect(submitted.issues[1]).toMatchObject({ outcome: 'denied', override: true });
    // "No issue" accepted saves as Cleared.
    const refusal = await claims.submitIssue(PAUL, 'REFUSAL', submitted.version);
    expect(refusal.issues[2]).toMatchObject({ outcome: 'cleared', override: false });
  });

  it('adds reasoning with the adjudicator name until it is accepted, which is final', async () => {
    const claims = await unlocked();
    const added = await claims.addReasoning(PAUL, 'ABLE', '  Seen the discharge note.  ');
    expect(added.issues[0]?.reasoningAdditions).toEqual([
      {
        id: 'ra-ABLE-1',
        text: 'Seen the discharge note.',
        author: expect.any(String) as string,
        at: NOW.toISOString(),
      },
    ]);
    expect((await claims.acceptReasoning(PAUL, 'ABLE')).issues[0]?.reasoningAccepted).toBe(true);
    await expect(claims.addReasoning(PAUL, 'ABLE', 'More')).rejects.toMatchObject({
      kind: 'conflict',
    });
  });

  it('follows the decision scenarios', async () => {
    setMockScenario('decision-error');
    await expect(service().getDecision(PAUL)).rejects.toMatchObject({ kind: 'server' });

    setMockScenario('decision-stale');
    const stale = await unlocked();
    await expect(stale.saveIssueDraft(PAUL, 'ABLE', EDIT, '1')).rejects.toMatchObject({
      kind: 'precondition_failed',
    });
    const latest = await stale.getDecision(PAUL);
    expect(latest.version).toBe('2');
    expect((await stale.saveIssueDraft(PAUL, 'ABLE', EDIT, latest.version)).version).toBe('3');

    setMockScenario('decision-locked');
    const locked = await unlocked();
    await expect(locked.submitIssue(PAUL, 'ABLE', '1')).rejects.toMatchObject({
      kind: 'conflict',
    });

    setMockScenario('decision-save-fails');
    const failing = await unlocked();
    await expect(failing.saveIssueDraft(PAUL, 'ABLE', EDIT, '1')).rejects.toMatchObject({
      kind: 'server',
    });
  });
});

describe('mock Complete (docs/06 §4.6, PLACEHOLDER G8; docs/03 §11)', () => {
  const NINA = 'CLM-2024-0517-001141';

  /** A shared store, a queue and a claims mock on it, with the decision unlocked. */
  async function setup() {
    const store = createMockQueueStore(() => NOW, 'America/New_York');
    const options = { latencyMs: 0, now: () => NOW, timeZone: 'America/New_York', store };
    const claims = createMockClaimsService(options);
    const queue = createMockQueueService(options);
    await claims.proceedWithout(PAUL);
    return { claims, queue, store };
  }

  async function submitAll(claims: ReturnType<typeof service>) {
    let draft = await claims.getDecision(PAUL);
    for (const issue of draft.issues) {
      draft = await claims.submitIssue(PAUL, issue.area, draft.version);
    }
  }

  it('refuses while an issue is not submitted (422) or the decision is locked (409)', async () => {
    await expect(service().completeDecision(PAUL, { note: '' }, 'key-1')).rejects.toMatchObject({
      kind: 'conflict',
    });
    const { claims } = await setup();
    await expect(claims.completeDecision(PAUL, { note: '' }, 'key-1')).rejects.toMatchObject({
      kind: 'validation',
    });
  });

  it('completes once: the note tagged Decision, the claim read-only, the row completed', async () => {
    const { claims, queue } = await setup();
    await submitAll(claims);
    const result = await claims.completeDecision(PAUL, { note: '  Able allowed.  ' }, 'key-1');
    expect(result).toEqual({
      determinationId: `det-${PAUL}`,
      issuedAt: NOW.toISOString(),
      claimStatus: 'completed',
    });
    expect((await claims.listNotes(PAUL))[0]).toMatchObject({
      tag: 'decision',
      text: 'Able allowed.',
    });
    expect(await claims.get(PAUL)).toMatchObject({ status: 'completed', readOnly: true });
    const page = await queue.list({ tab: 'completed', page: 1 });
    expect(page.rows.map((row) => row.claimId)).toContain(PAUL);
    expect((await queue.getSummary()).completedToday).toBeGreaterThan(0);

    // The same key replays the first answer (N15); another key is refused.
    await expect(claims.completeDecision(PAUL, { note: '' }, 'key-1')).resolves.toEqual(result);
    await expect(claims.completeDecision(PAUL, { note: '' }, 'key-2')).rejects.toMatchObject({
      kind: 'conflict',
    });
    // Read-only: no more notes or decision writes.
    await expect(claims.addNote(PAUL, { tag: 'general', text: 'Later' })).rejects.toMatchObject({
      kind: 'conflict',
    });
    await expect(claims.acceptReasoning(PAUL, 'ABLE')).rejects.toMatchObject({
      kind: 'conflict',
    });
  });

  it('adds no note when none was given, and fails with complete-fails', async () => {
    const { claims } = await setup();
    await submitAll(claims);
    setMockScenario('complete-fails');
    await expect(claims.completeDecision(PAUL, { note: '' }, 'key-1')).rejects.toMatchObject({
      kind: 'server',
    });
    setMockScenario('');
    await claims.completeDecision(PAUL, { note: '   ' }, 'key-1');
    expect(await claims.listNotes(PAUL)).toEqual([]);
  });

  it('opens a completed Dashboard row read-only, decided and unlocked (N16)', async () => {
    const claims = service();
    expect(await claims.get(NINA)).toMatchObject({ status: 'completed', readOnly: true });
    expect((await claims.getReflection(NINA)).locked).toBe(false);
    const draft = await claims.getDecision(NINA);
    expect(draft.issues.every((issue) => issue.submittedAt !== null)).toBe(true);
    expect(draft.issues.map((issue) => issue.outcome)).toEqual(['denied', 'cleared', 'cleared']);
    await expect(claims.completeDecision(NINA, { note: '' }, 'key-1')).rejects.toMatchObject({
      kind: 'conflict',
    });
    await expect(claims.resolveFlag(NINA, 'f-1', { outcome: 'resolved' })).rejects.toMatchObject({
      kind: 'conflict',
    });
  });
});
