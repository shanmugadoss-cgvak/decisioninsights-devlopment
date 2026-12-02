import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { EMPTY_FILTERS } from '@/features/claim-file/history/historyRules';
import { issueAnalysis } from '@/mocks/fixtures/placeholder/analysis';
import { claimantHistory } from '@/mocks/fixtures/placeholder/history';
import { conversation } from '@/mocks/fixtures/placeholder/conversation';
import { claimFile, claimFlags } from '@/mocks/fixtures/provisional/claim-file';
import { decisionDraft } from '@/mocks/fixtures/provisional/decision';
import { claimDocuments } from '@/mocks/fixtures/provisional/documents';
import { queueClaims } from '@/mocks/fixtures/provisional/queue';
import {
  createRealClaimsService,
  toAddQuestionBody,
  toAddReasoningBody,
  toCallAnswersBody,
  toCompleteBody,
  toContactAttemptBody,
  toHistoryParams,
  toIssueDraftBody,
  toNoteBody,
  toResolveBody,
  toSendBody,
} from './claims';
import { createHttpClient } from './client';

const ORIGIN = 'https://api.test.example';
const BASE = `${ORIGIN}/api/v1/adjudicator`;
const server = setupServer();

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});
afterEach(() => {
  server.resetHandlers();
});
afterAll(() => {
  server.close();
});

const claims = () => createRealClaimsService(createHttpClient(ORIGIN));

/** A reflection state on the wire (PROVISIONAL), with overrides. */
const stateDto = (overrides: Record<string, unknown> = {}) => ({
  status: 'need_review',
  decision_locked: true,
  last_audit: null,
  max_rounds: 2,
  current_round: 0,
  sent_at: null,
  deadline_at: null,
  call_window_ends_at: null,
  call_back_by: null,
  max_call_attempts: 2,
  suggested: [],
  rounds: [],
  contact_attempts: [],
  how_proceeded: null,
  responses_viewed: false,
  close_reason: null,
  ...overrides,
});
const row = queueClaims(new Date('2026-09-04T14:00:00Z'), 'America/New_York')[0];
if (!row) throw new Error('Fixture missing.');

describe('real claims service (PROVISIONAL / PLACEHOLDER contract, docs/06 §4.3)', () => {
  it('maps the claim file, escaping the claim ID in the path', async () => {
    let path = '';
    server.use(
      http.get(`${BASE}/claims/:id`, ({ request }) => {
        path = new URL(request.url).pathname;
        return HttpResponse.json(claimFile(row.item));
      }),
    );
    const claim = await claims().get('CLM 1/2');
    expect(path).toBe('/api/v1/adjudicator/claims/CLM%201%2F2');
    expect(claim).toMatchObject({
      claimantName: 'Paul Nader',
      issueCount: 3,
      decidedCount: 0,
      glance: { criticalFacts: 18, documentsReceived: 6, documentsRequired: 7 },
      readiness: { overallPercent: 76 },
    });
    expect(claim.readiness.issues.map((issue) => issue.percent)).toEqual([79, 67, 81]);
    expect(claim.timeline[0]).toMatchObject({
      text: 'Separated from Harbor Logistics — lack of work; last day worked 07/31',
      to: null,
      source: 'Employer Separation Notice',
    });
    expect(claim.evidence[2]).toEqual({
      description: 'Childcare evidence',
      required: 1,
      received: 0,
      complete: false,
    });
    expect(claim.issues[0]).toMatchObject({
      area: 'ABLE',
      label: 'Able To Work',
      shortLabel: 'Able',
      claimantAnswer: true,
      aiFinding: false,
      subtype: { label: 'Illness or Injury' },
      recommendation: 'deny',
      confidence: 98,
      conclusion: { headline: 'No disqualifying condition identified' },
    });
    expect(claim.issues[0]?.conclusion.keyFindings[0]?.title).toBe(
      'Hospitalized for 2 days (08/03–08/04)',
    );
  });

  it('reads the reflection summary and the flags', async () => {
    server.use(
      http.get(`${BASE}/claims/:id/reflection`, () =>
        HttpResponse.json(
          stateDto({
            status: 'sent',
            current_round: 1,
            sent_at: '2026-09-04T13:30:00Z',
            deadline_at: '2026-09-06T13:30:00Z',
            contact_attempts: [
              {
                type: 'call',
                outcome: 'no_answer',
                message_left: true,
                note: 'Voicemail',
                at: '2026-09-04T12:00:00Z',
              },
            ],
          }),
        ),
      ),
      http.get(`${BASE}/claims/:id/flags`, () => HttpResponse.json(claimFlags())),
    );
    expect(await claims().getReflection('c1')).toEqual({
      status: 'sent',
      locked: true,
      lastAudit: null,
      maxRounds: 2,
      currentRound: 1,
      sentAt: '2026-09-04T13:30:00Z',
      deadlineAt: '2026-09-06T13:30:00Z',
      callWindowEndsAt: null,
      callBackBy: null,
      maxCallAttempts: 2,
      suggested: [],
      rounds: [],
      contactAttempts: [
        {
          type: 'call',
          outcome: 'no_answer',
          messageLeft: true,
          note: 'Voicemail',
          at: '2026-09-04T12:00:00Z',
        },
      ],
      howProceeded: null,
      responsesViewed: false,
      closeReason: null,
    });
    const flags = await claims().listFlags('c1');
    expect(flags.map((flag) => flag.id)).toEqual(['date', 'availability', 'employer', 'childcare']);
  });

  it('maps the reflection questions and answers (PROVISIONAL; answer source and documents PLACEHOLDER)', async () => {
    const question = {
      id: 'q1',
      text: 'Was Paul available after discharge?',
      origin: 'ai',
      follow_up: false,
      state: 'answered',
      answer: {
        text: 'Yes.',
        at: '2026-09-04T13:30:00Z',
        by: 'Paul Nader',
        on_behalf_of: 'Sarah Johnson',
        source: 'call',
        documents: ['Clearance.pdf'],
      },
    };
    server.use(
      http.get(`${BASE}/claims/:id/reflection`, () =>
        HttpResponse.json(
          stateDto({
            status: 'handled',
            decision_locked: false,
            last_audit: { action: 'handled', at: '2026-09-04T13:30:00Z' },
            rounds: [{ round: 1, channel: 'phone', sent_at: null, questions: [question] }],
            how_proceeded: 'called_claimant',
          }),
        ),
      ),
    );
    const reflection = await claims().getReflection('c1');
    expect(reflection.howProceeded).toBe('called_claimant');
    expect(reflection.rounds[0]).toMatchObject({ round: 1, channel: 'phone', sentAt: null });
    expect(reflection.rounds[0]?.questions[0]).toEqual({
      id: 'q1',
      text: 'Was Paul available after discharge?',
      origin: 'ai',
      followUp: false,
      state: 'answered',
      answer: {
        text: 'Yes.',
        at: '2026-09-04T13:30:00Z',
        by: 'Paul Nader',
        onBehalfOf: 'Sarah Johnson',
        source: 'call',
        documents: ['Clearance.pdf'],
      },
    });
  });

  it('rejects a reflection state with an unknown question state', async () => {
    server.use(
      http.get(`${BASE}/claims/:id/reflection`, () =>
        HttpResponse.json(
          stateDto({
            suggested: [
              { id: 'q', text: 'x', origin: 'ai', follow_up: false, state: 'draft', answer: null },
            ],
          }),
        ),
      ),
    );
    await expect(claims().getReflection('c1')).rejects.toMatchObject({ kind: 'contract' });
  });

  it('adds a question with only its trimmed text, and removes one by escaped ID', async () => {
    let body: unknown = null;
    let removed = '';
    server.use(
      http.post(`${BASE}/claims/:id/reflection/questions`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(
          {
            id: 'rq-9',
            text: 'Did you look for work?',
            origin: 'adjudicator',
            follow_up: false,
            state: 'suggested',
            answer: null,
          },
          { status: 201 },
        );
      }),
      http.delete(`${BASE}/claims/:id/reflection/questions/:qid`, ({ request }) => {
        removed = new URL(request.url).pathname;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const added = await claims().addQuestion('c1', '  Did you look for work?  ');
    expect(body).toEqual({ text: 'Did you look for work?' });
    expect(added).toMatchObject({ id: 'rq-9', origin: 'adjudicator', state: 'suggested' });
    await claims().removeQuestion('c1', 'rq 9/x');
    expect(removed).toBe('/api/v1/adjudicator/claims/c1/reflection/questions/rq%209%2Fx');
  });

  it('refuses an empty or over-long question before sending it', () => {
    expect(() => toAddQuestionBody('   ')).toThrow();
    expect(() => toAddQuestionBody('x'.repeat(501))).toThrow();
    expect(toAddQuestionBody('x'.repeat(500)).text).toHaveLength(500);
  });

  it('sends the ticked questions, skips and marks responses viewed; maps a 409', async () => {
    const bodies: unknown[] = [];
    const paths: string[] = [];
    server.use(
      http.post(`${BASE}/claims/:id/reflection/send`, async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json(
          stateDto({ status: 'sent', current_round: 1, deadline_at: '2026-09-06T13:30:00Z' }),
        );
      }),
      http.post(`${BASE}/claims/:id/reflection/proceed-without`, ({ request }) => {
        paths.push(new URL(request.url).pathname);
        return HttpResponse.json(
          stateDto({ status: 'proceeded', decision_locked: false, how_proceeded: 'skipped' }),
        );
      }),
      http.post(`${BASE}/claims/:id/reflection/responses-viewed`, ({ request }) => {
        paths.push(new URL(request.url).pathname);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const sent = await claims().sendQuestions('c1', ['rq-1', 'rq-9']);
    expect(bodies).toEqual([{ question_ids: ['rq-1', 'rq-9'] }]);
    expect(sent).toMatchObject({
      status: 'sent',
      locked: true,
      deadlineAt: '2026-09-06T13:30:00Z',
    });
    expect(await claims().proceedWithout('c1')).toMatchObject({
      status: 'proceeded',
      locked: false,
      howProceeded: 'skipped',
    });
    await claims().markResponsesViewed('c1');
    expect(paths).toEqual([
      '/api/v1/adjudicator/claims/c1/reflection/proceed-without',
      '/api/v1/adjudicator/claims/c1/reflection/responses-viewed',
    ]);
    expect(() => toSendBody([])).toThrow();

    server.use(
      http.post(`${BASE}/claims/:id/reflection/send`, () =>
        HttpResponse.json({ detail: 'Round limit reached' }, { status: 409 }),
      ),
    );
    await expect(claims().sendQuestions('c1', ['rq-1'])).rejects.toMatchObject({
      kind: 'conflict',
    });
  });

  it('logs an unanswered call and saves the answers given on a call (PLACEHOLDER G10)', async () => {
    const bodies: Record<string, unknown> = {};
    server.use(
      http.post(`${BASE}/claims/:id/reflection/contact-attempts`, async ({ request }) => {
        bodies[new URL(request.url).pathname] = await request.json();
        return HttpResponse.json(
          stateDto({
            call_window_ends_at: '2026-12-05T05:00:00Z',
            call_back_by: '2026-12-05T05:00:00Z',
            contact_attempts: [
              {
                type: 'call',
                outcome: 'no_answer',
                message_left: true,
                note: null,
                at: '2026-12-02T15:00:00Z',
              },
            ],
          }),
        );
      }),
      http.post(`${BASE}/claims/:id/reflection/handled`, async ({ request }) => {
        bodies[new URL(request.url).pathname] = await request.json();
        return HttpResponse.json(
          stateDto({
            status: 'handled',
            decision_locked: false,
            how_proceeded: 'called_claimant',
            responses_viewed: true,
          }),
        );
      }),
    );
    const logged = await claims().logContactAttempt('c 1', { note: '   ' });
    expect(logged).toMatchObject({
      callWindowEndsAt: '2026-12-05T05:00:00Z',
      callBackBy: '2026-12-05T05:00:00Z',
      maxCallAttempts: 2,
      contactAttempts: [{ type: 'call', outcome: 'no_answer', messageLeft: true }],
    });
    const saved = await claims().saveCallAnswers('c 1', [
      { questionId: 'rq-1', answer: '  Yes, from 08/05.  ' },
    ]);
    expect(saved).toMatchObject({
      status: 'handled',
      locked: false,
      howProceeded: 'called_claimant',
    });
    expect(bodies).toEqual({
      // A blank additional message is left out.
      '/api/v1/adjudicator/claims/c%201/reflection/contact-attempts': {
        outcome: 'no_answer',
        message_left: true,
      },
      '/api/v1/adjudicator/claims/c%201/reflection/handled': {
        answers: [{ question_id: 'rq-1', answer: 'Yes, from 08/05.' }],
      },
    });

    server.use(
      http.post(`${BASE}/claims/:id/reflection/contact-attempts`, () =>
        HttpResponse.json({ detail: 'Call attempt limit reached' }, { status: 409 }),
      ),
      http.post(`${BASE}/claims/:id/reflection/handled`, () =>
        HttpResponse.json({ detail: 'boom' }, { status: 500 }),
      ),
    );
    await expect(claims().logContactAttempt('c1', { note: '' })).rejects.toMatchObject({
      kind: 'conflict',
    });
    await expect(
      claims().saveCallAnswers('c1', [{ questionId: 'rq-1', answer: 'Yes' }]),
    ).rejects.toMatchObject({ kind: 'server' });
  });

  it('builds the call bodies within their limits', () => {
    expect(toContactAttemptBody({ note: ' Left voicemail ' })).toEqual({
      outcome: 'no_answer',
      message_left: true,
      note: 'Left voicemail',
    });
    expect(toContactAttemptBody({ note: 'x'.repeat(300) }).note).toHaveLength(300);
    expect(() => toContactAttemptBody({ note: 'x'.repeat(301) })).toThrow();
    expect(() => toCallAnswersBody([])).toThrow();
    expect(() => toCallAnswersBody([{ questionId: 'rq-1', answer: '   ' }])).toThrow();
    expect(() => toCallAnswersBody([{ questionId: 'rq-1', answer: 'x'.repeat(2001) }])).toThrow();
    expect(
      toCallAnswersBody([{ questionId: 'rq-1', answer: 'x'.repeat(2000) }]).answers,
    ).toHaveLength(1);
  });

  it('posts a resolve with only the documented fields', async () => {
    let body: unknown = null;
    server.use(
      http.post(`${BASE}/claims/:id/flags/:flagId/resolve`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({
          ...claimFlags()[0],
          state: 'resolved',
          resolution: {
            note: 'ok',
            by: { name: 'Sarah Johnson', initials: 'SJ' },
            at: '2026-09-04T15:00:00Z',
          },
        });
      }),
    );
    const flag = await claims().resolveFlag('c1', 'date', { outcome: 'resolved', note: '  ok  ' });
    expect(body).toEqual({ outcome: 'resolved', note: 'ok' });
    expect(flag.resolution).toMatchObject({ note: 'ok', byInitials: 'SJ' });
  });

  it('drops the note for "no resolution needed" and when blank; refuses over 200', () => {
    expect(toResolveBody({ outcome: 'no_resolution_needed', note: 'x' })).toEqual({
      outcome: 'no_resolution_needed',
    });
    expect(toResolveBody({ outcome: 'resolved', note: '   ' })).toEqual({ outcome: 'resolved' });
    expect(() => toResolveBody({ outcome: 'resolved', note: 'a'.repeat(201) })).toThrow();
  });

  it('reads the conversation (PLACEHOLDER, G5) and the documents', async () => {
    server.use(
      http.get(`${BASE}/claims/:id/conversation`, () =>
        HttpResponse.json({ messages: conversation(row.item.filed_at, 'America/New_York') }),
      ),
      http.get(`${BASE}/claims/:id/documents`, () =>
        HttpResponse.json(claimDocuments(row.item.filed_at)),
      ),
    );
    const turns = await claims().getConversation('c1');
    expect(turns).toHaveLength(24);
    expect(turns[1]?.highlights[0]).toEqual({ start: 6, end: 37, issue: 'ABLE' });
    const documents = await claims().listDocuments('c1');
    expect(documents.map((document) => document.fileName)).toContain('Employer Response.pdf');
    expect(documents.find((document) => document.kind === 'transcript')?.sizeBytes).toBeNull();
  });

  it('fetches a document file as a Blob with its type, escaping both IDs in the path', async () => {
    let path = '';
    server.use(
      http.get(`${BASE}/claims/:id/documents/:docId/content`, ({ request }) => {
        path = new URL(request.url).pathname;
        return new HttpResponse('%PDF-1.4 sample', {
          headers: { 'Content-Type': 'application/pdf' },
        });
      }),
    );
    const file = await claims().getDocumentContent('CLM 1/2', 'doc a/b');
    expect(path).toBe('/api/v1/adjudicator/claims/CLM%201%2F2/documents/doc%20a%2Fb/content');
    expect(file).toBeInstanceOf(Blob);
    expect(file.type).toBe('application/pdf');
    expect(await file.text()).toBe('%PDF-1.4 sample');
  });

  it('reports a missing or forbidden document file as an error', async () => {
    server.use(
      http.get(`${BASE}/claims/:id/documents/:docId/content`, ({ params }) =>
        params.docId === 'gone'
          ? new HttpResponse(null, { status: 404 })
          : new HttpResponse(null, { status: 403 }),
      ),
    );
    await expect(claims().getDocumentContent('c1', 'gone')).rejects.toMatchObject({
      kind: 'not_found',
    });
    await expect(claims().getDocumentContent('c1', 'secret')).rejects.toMatchObject({
      kind: 'forbidden',
    });
  });

  it('reads the notes and posts a new note with only tag and text', async () => {
    let body: unknown = null;
    const dto = {
      id: 'n1',
      tag: 'ABLE',
      text: 'Checked the discharge date',
      author: { name: 'Sarah Johnson', initials: 'SJ' },
      created_at: '2026-09-04T15:00:00Z',
    };
    server.use(
      http.get(`${BASE}/claims/:id/notes`, () => HttpResponse.json([dto])),
      http.post(`${BASE}/claims/:id/notes`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(dto, { status: 201 });
      }),
    );
    expect(await claims().listNotes('c1')).toEqual([
      {
        id: 'n1',
        tag: 'ABLE',
        text: 'Checked the discharge date',
        authorName: 'Sarah Johnson',
        authorInitials: 'SJ',
        createdAt: '2026-09-04T15:00:00Z',
      },
    ]);
    const note = await claims().addNote('c1', {
      tag: 'ABLE',
      text: '  Checked the discharge date ',
    });
    expect(body).toEqual({ tag: 'ABLE', text: 'Checked the discharge date' });
    expect(note.id).toBe('n1');
  });

  it('refuses an empty note or one over 500 characters', () => {
    expect(() => toNoteBody({ tag: 'ABLE', text: '  ' })).toThrow();
    expect(() => toNoteBody({ tag: 'ABLE', text: 'a'.repeat(501) })).toThrow();
    expect(toNoteBody({ tag: 'ABLE', text: 'a'.repeat(500) }).text).toHaveLength(500);
  });

  it('reads one issue analysis (PLACEHOLDER, G6), escaping the area in the path', async () => {
    let path = '';
    server.use(
      http.get(`${BASE}/claims/:id/issues/:area/analysis`, ({ request }) => {
        path = new URL(request.url).pathname;
        return HttpResponse.json(issueAnalysis('ABLE', row.item.filed_at, 'America/New_York'));
      }),
    );
    const analysis = await claims().getAnalysis('c1', 'ABLE/X');
    expect(path).toBe('/api/v1/adjudicator/claims/c1/issues/ABLE%2FX/analysis');
    expect(analysis.facts[2]).toMatchObject({
      ref: 'A3',
      status: 'disputed',
      note: 'Claimant also said "entire week"',
      messageIds: ['M-0042', 'M-0050'],
      evidenceIds: ['E-001', 'E-002'],
      sources: [
        { kind: 'document', ref: 'E-001' },
        { kind: 'conversation', ref: 'M-0042' },
      ],
    });
    expect(analysis.findings[0]).toMatchObject({
      number: '1',
      leadFactRef: 'A4',
      factRefs: ['A3', 'A4', 'A7'],
    });
    expect(analysis.evidence[0]).toMatchObject({
      fileName: 'Hospital Discharge Summary.pdf',
      source: { type: 'hospital', short: 'Discharge' },
    });
  });

  it('rejects an analysis that breaks the contract', async () => {
    server.use(
      http.get(`${BASE}/claims/:id/issues/:area/analysis`, () =>
        HttpResponse.json({ area: 'ABLE', facts: [{ ref: 'A1', status: 'unknown' }] }),
      ),
    );
    await expect(claims().getAnalysis('c1', 'ABLE')).rejects.toMatchObject({ kind: 'contract' });
  });

  it('reads the claimant history with the filters as query parameters (PLACEHOLDER, G9)', async () => {
    let url: URL | null = null;
    server.use(
      http.get(`${BASE}/claimants/:id/history`, ({ request }) => {
        url = new URL(request.url);
        return HttpResponse.json(claimantHistory(EMPTY_FILTERS));
      }),
    );
    const history = await claims().getHistory('cl 48/21', {
      ...EMPTY_FILTERS,
      benefitYears: ['2026', '2024'],
      issues: ['ABLE', 'REFUSAL'],
      match: 'all',
      decisions: ['deny'],
      discrepancies: ['none'],
      sort: 'oldest',
    });
    const requested = url as URL | null;
    expect(requested?.pathname).toBe('/api/v1/adjudicator/claimants/cl%2048%2F21/history');
    expect(requested?.search).toBe(
      '?benefitYears=2026%2C2024&issues=ABLE%2CREFUSAL&match=all&decisions=deny&discrepancies=none&sort=oldest',
    );
    // No claimant name or other personal data in the request.
    expect(requested?.href).not.toMatch(/Paul|Nader/);
    expect(history.weeks[0]).toMatchObject({ claimId: 'CLM-H-20260801', weekEnding: '2026-08-01' });
    expect(history.options.issueTypes[0]).toMatchObject({ type: 'ABLE', shortLabel: 'Able' });
  });

  it('leaves empty filters out of the query, and Match with fewer than two issue types', () => {
    expect(toHistoryParams(EMPTY_FILTERS).toString()).toBe('sort=newest');
    expect(toHistoryParams({ ...EMPTY_FILTERS, issues: ['ABLE'], match: 'all' }).toString()).toBe(
      'issues=ABLE&sort=newest',
    );
  });

  it('rejects a history that breaks the contract', async () => {
    server.use(
      http.get(`${BASE}/claimants/:id/history`, () =>
        HttpResponse.json({ weeks: [{ claim_id: 'x', week_ending: '08/01/2026' }], options: {} }),
      ),
    );
    await expect(claims().getHistory('c1', EMPTY_FILTERS)).rejects.toMatchObject({
      kind: 'contract',
    });
  });

  it('reads the decision draft and saves one issue with If-Match (PLACEHOLDER, G7)', async () => {
    const draft = decisionDraft(claimFile(row.item).issues, new Date('2026-09-04T14:00:00Z'), 3);
    const seen: { path: string; ifMatch: string | null; body: unknown }[] = [];
    server.use(
      http.get(`${BASE}/claims/:id/decision`, () => HttpResponse.json(draft)),
      http.put(`${BASE}/claims/:id/decision/issues/:area`, async ({ request }) => {
        seen.push({
          path: new URL(request.url).pathname,
          ifMatch: request.headers.get('If-Match'),
          body: await request.json(),
        });
        return HttpResponse.json({ ...draft, version: '4' });
      }),
    );
    const read = await claims().getDecision('c 1');
    expect(read.version).toBe('3');
    expect(read.issues[0]).toMatchObject({
      area: 'ABLE',
      acceptSubtype: true,
      acceptDecision: true,
      subtype: null,
      decision: null,
      submittedAt: null,
      outcome: null,
      reasoningAdditions: [],
    });
    expect(read.issues[0]?.subtypeOptions[0]).toEqual({ code: 1, label: 'Illness or Injury' });

    const saved = await claims().saveIssueDraft(
      'c 1',
      'A/B',
      {
        acceptSubtype: false,
        acceptDecision: false,
        subtype: { code: 3, label: 'Medical restriction' },
        decision: 'allow',
        yourReasoning: 'Cleared on 08/05.',
        determinationText: 'Text',
      },
      '3',
    );
    expect(saved.version).toBe('4');
    expect(seen).toEqual([
      {
        path: '/api/v1/adjudicator/claims/c%201/decision/issues/A%2FB',
        ifMatch: '3',
        body: {
          accept_subtype: false,
          accept_decision: false,
          subtype_code: 3,
          decision: 'allow',
          your_reasoning: 'Cleared on 08/05.',
          determination_text: 'Text',
        },
      },
    ]);
  });

  it('sends no override for a ticked box, and refuses texts over their limits', () => {
    const edit = {
      acceptSubtype: true,
      acceptDecision: true,
      subtype: { code: 3, label: 'Medical restriction' },
      decision: 'deny' as const,
      yourReasoning: '',
      determinationText: 'Text',
    };
    expect(toIssueDraftBody(edit)).toMatchObject({ subtype_code: null, decision: null });
    expect(() => toIssueDraftBody({ ...edit, yourReasoning: 'x'.repeat(2001) })).toThrow();
    expect(() => toIssueDraftBody({ ...edit, determinationText: 'x'.repeat(4001) })).toThrow();
    expect(toAddReasoningBody('  More facts.  ')).toEqual({ text: 'More facts.' });
    expect(() => toAddReasoningBody('   ')).toThrow();
    expect(() => toAddReasoningBody('x'.repeat(2001))).toThrow();
  });

  it('adds and accepts reasoning, submits with If-Match, and maps 409 and 412', async () => {
    const draft = decisionDraft(claimFile(row.item).issues, new Date('2026-09-04T14:00:00Z'), 5);
    const calls: unknown[][] = [];
    const record = async (request: Request) => {
      const text = await request.text();
      calls.push([
        new URL(request.url).pathname,
        request.headers.get('If-Match'),
        text === '' ? null : (JSON.parse(text) as unknown),
      ]);
    };
    server.use(
      http.post(`${BASE}/claims/:id/decision/issues/:area/reasoning`, async ({ request }) => {
        await record(request);
        return HttpResponse.json(draft);
      }),
      http.post(
        `${BASE}/claims/:id/decision/issues/:area/reasoning/accept`,
        async ({ request }) => {
          await record(request);
          return HttpResponse.json(draft);
        },
      ),
      http.post(`${BASE}/claims/:id/decision/issues/:area/submit`, async ({ request }) => {
        await record(request);
        return HttpResponse.json({
          ...draft,
          issues: draft.issues.map((issue, index) =>
            index === 0
              ? { ...issue, submitted_at: '2026-09-04T14:05:00Z', outcome: 'denied' }
              : issue,
          ),
        });
      }),
    );
    await claims().addReasoning('c1', 'ABLE', ' Seen the note. ');
    await claims().acceptReasoning('c1', 'ABLE');
    const submitted = await claims().submitIssue('c1', 'ABLE', '5');
    expect(submitted.issues[0]).toMatchObject({
      submittedAt: '2026-09-04T14:05:00Z',
      outcome: 'denied',
      override: false,
    });
    const path = '/api/v1/adjudicator/claims/c1/decision/issues/ABLE';
    expect(calls).toEqual([
      [`${path}/reasoning`, null, { text: 'Seen the note.' }],
      [`${path}/reasoning/accept`, null, null],
      [`${path}/submit`, '5', null],
    ]);

    server.use(
      http.post(`${BASE}/claims/:id/decision/issues/:area/submit`, () =>
        HttpResponse.json({ detail: 'Locked' }, { status: 409 }),
      ),
      http.put(`${BASE}/claims/:id/decision/issues/:area`, () =>
        HttpResponse.json({ detail: 'Stale' }, { status: 412 }),
      ),
    );
    await expect(claims().submitIssue('c1', 'ABLE', '5')).rejects.toMatchObject({
      kind: 'conflict',
      status: 409,
    });
    await expect(
      claims().saveIssueDraft(
        'c1',
        'ABLE',
        {
          acceptSubtype: true,
          acceptDecision: true,
          subtype: null,
          decision: null,
          yourReasoning: '',
          determinationText: 'Text',
        },
        '5',
      ),
    ).rejects.toMatchObject({ kind: 'precondition_failed', status: 412 });
  });

  it('rejects a decision draft that breaks the contract', async () => {
    server.use(
      http.get(`${BASE}/claims/:id/decision`, () =>
        HttpResponse.json({ version: '1', issues: [{ area: 'ABLE', outcome: 'maybe' }] }),
      ),
    );
    await expect(claims().getDecision('c1')).rejects.toMatchObject({ kind: 'contract' });
  });

  it('completes with the Idempotency-Key and the trimmed note, left out when empty (G8)', async () => {
    const calls: [string | null, unknown][] = [];
    server.use(
      http.post(`${BASE}/claims/:id/determination`, async ({ request, params }) => {
        expect(params.id).toBe('c 1');
        calls.push([request.headers.get('Idempotency-Key'), await request.json()]);
        return HttpResponse.json(
          {
            determination_id: 'det-1',
            issued_at: '2026-09-04T14:10:00Z',
            claim_status: 'completed',
          },
          { status: 201 },
        );
      }),
    );
    await expect(
      claims().completeDecision('c 1', { note: '  Able allowed.  ' }, 'key-1'),
    ).resolves.toEqual({
      determinationId: 'det-1',
      issuedAt: '2026-09-04T14:10:00Z',
      claimStatus: 'completed',
    });
    await claims().completeDecision('c 1', { note: '   ' }, 'key-2');
    expect(calls).toEqual([
      ['key-1', { note: 'Able allowed.' }],
      ['key-2', {}],
    ]);
    expect(() => toCompleteBody({ note: 'x'.repeat(2001) })).toThrow();

    for (const [status, kind] of [
      [409, 'conflict'],
      [422, 'validation'],
      [500, 'server'],
    ] as const) {
      server.use(
        http.post(`${BASE}/claims/:id/determination`, () =>
          HttpResponse.json({ detail: 'No' }, { status }),
        ),
      );
      await expect(claims().completeDecision('c1', { note: '' }, 'key-3')).rejects.toMatchObject({
        kind,
        status,
      });
    }
    server.use(
      http.post(`${BASE}/claims/:id/determination`, () =>
        HttpResponse.json({ determination_id: 'det-1', claim_status: 'open' }, { status: 201 }),
      ),
    );
    await expect(claims().completeDecision('c1', { note: '' }, 'key-4')).rejects.toMatchObject({
      kind: 'contract',
    });
  });

  it('rejects a claim file that breaks the contract', async () => {
    server.use(http.get(`${BASE}/claims/:id`, () => HttpResponse.json({ claim_id: 'x' })));
    await expect(claims().get('x')).rejects.toMatchObject({ kind: 'contract' });
  });
});
