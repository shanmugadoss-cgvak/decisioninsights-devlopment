import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { issueAnalysis } from '@/mocks/fixtures/placeholder/analysis';
import { conversation } from '@/mocks/fixtures/placeholder/conversation';
import { claimFile, claimFlags } from '@/mocks/fixtures/provisional/claim-file';
import { claimDocuments } from '@/mocks/fixtures/provisional/documents';
import { queueClaims } from '@/mocks/fixtures/provisional/queue';
import { createRealClaimsService, toNoteBody, toResolveBody } from './claims';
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
        HttpResponse.json({
          status: 'sent',
          decision_locked: true,
          last_audit: null,
          suggested: [],
          rounds: [],
          how_proceeded: null,
        }),
      ),
      http.get(`${BASE}/claims/:id/flags`, () => HttpResponse.json(claimFlags())),
    );
    expect(await claims().getReflection('c1')).toEqual({
      status: 'sent',
      locked: true,
      lastAudit: null,
      suggested: [],
      rounds: [],
      howProceeded: null,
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
        HttpResponse.json({
          status: 'handled',
          decision_locked: false,
          last_audit: { action: 'handled', at: '2026-09-04T13:30:00Z' },
          suggested: [],
          rounds: [{ round: 1, channel: 'phone', sent_at: null, questions: [question] }],
          how_proceeded: 'called_claimant',
        }),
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
        HttpResponse.json({
          status: 'sent',
          decision_locked: true,
          last_audit: null,
          suggested: [
            { id: 'q', text: 'x', origin: 'ai', follow_up: false, state: 'draft', answer: null },
          ],
          rounds: [],
          how_proceeded: null,
        }),
      ),
    );
    await expect(claims().getReflection('c1')).rejects.toMatchObject({ kind: 'contract' });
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

  it('rejects a claim file that breaks the contract', async () => {
    server.use(http.get(`${BASE}/claims/:id`, () => HttpResponse.json({ claim_id: 'x' })));
    await expect(claims().get('x')).rejects.toMatchObject({ kind: 'contract' });
  });
});
