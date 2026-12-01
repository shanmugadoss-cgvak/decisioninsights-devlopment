import { describe, expect, it } from 'vitest';
import { createMockClaimsService } from '@/mocks/services/claims.mock';
import type { IssueAnalysis } from '@/types/models';
import {
  analysisSummary,
  evidenceFacts,
  findFact,
  findFinding,
  leadFact,
  messageFacts,
  stepKey,
  tracePath,
} from './analysisRules';

const NOW = new Date('2026-09-04T14:00:00Z');
const PAUL = 'CLM-2024-0520-001234';
const analysisOf = (area: string) =>
  createMockClaimsService({
    latencyMs: 0,
    now: () => NOW,
    timeZone: 'America/New_York',
  }).getAnalysis(PAUL, area);

function need<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`${what} missing from the sample.`);
  return value;
}

describe('analysis summary (DI-FR-AN-01)', () => {
  it.each([
    ['ABLE', { established: 4, facts: 7, findings: 4, policies: 3 }],
    ['AVAILABLE', { established: 2, facts: 5, findings: 3, policies: 3 }],
    ['REFUSAL', { established: 3, facts: 4, findings: 3, policies: 3 }],
  ])('%s', async (area, expected) => {
    expect(analysisSummary(await analysisOf(area))).toEqual(expected);
  });

  it('counts nothing for an empty package', () => {
    const empty: IssueAnalysis = {
      area: 'X',
      confidence: null,
      facts: [],
      findings: [],
      messages: [],
      evidence: [],
      policies: [],
    };
    expect(analysisSummary(empty)).toEqual({ established: 0, facts: 0, findings: 0, policies: 0 });
  });
});

describe('trace path (DI-FR-AN-10, -11)', () => {
  it('runs Fact → Conversation → Evidence → Policy, marking a contradicting document', async () => {
    const able = await analysisOf('ABLE');
    const finding1 = need(findFinding(able, 'AB-1'), 'AB-1');
    const finding4 = need(findFinding(able, 'AB-4'), 'AB-4');
    expect(tracePath(need(findFact(able, 'A3'), 'A3'), finding1)).toEqual([
      { kind: 'fact', id: 'A3' },
      { kind: 'message', id: 'M-0042' },
      { kind: 'message', id: 'M-0050' },
      { kind: 'evidence', id: 'E-001', contradicts: false },
      { kind: 'evidence', id: 'E-002', contradicts: false },
      { kind: 'policy', id: 'POL-AB-001' },
    ]);
    expect(tracePath(need(findFact(able, 'A4'), 'A4'), finding1).map(stepKey)).toEqual([
      'fact:A4',
      'message:M-0048',
      'evidence:E-002',
      'policy:POL-AB-001',
    ]);
    // The Doctor's Note lists no restrictions: it contradicts A5.
    expect(tracePath(need(findFact(able, 'A5'), 'A5'), finding4)[2]).toEqual({
      kind: 'evidence',
      id: 'E-002',
      contradicts: true,
    });
    // A fact without documents goes straight to the policy.
    expect(tracePath(need(findFact(able, 'A6'), 'A6'), finding4).map(stepKey)).toEqual([
      'fact:A6',
      'message:M-0046',
      'policy:POL-AB-003',
    ]);
  });

  it('opens on the lead fact, or the first related fact when the lead is not one of them', async () => {
    const able = await analysisOf('ABLE');
    const finding1 = need(findFinding(able, 'AB-1'), 'AB-1');
    expect(leadFact(finding1)).toBe('A4');
    expect(leadFact(need(findFinding(able, 'AB-2'), 'AB-2'))).toBe('A3');
    expect(leadFact({ ...finding1, leadFactRef: 'Z9' })).toBe('A3');
  });
});

describe('what a quote or a document touches (prototype 234–244)', () => {
  it('lists the facts a claimant answer supports', async () => {
    const able = await analysisOf('ABLE');
    expect(messageFacts(able, 'M-0048').map((fact) => fact.ref)).toEqual(['A4', 'A5']);
    expect(messageFacts(able, 'M-9999')).toEqual([]);
  });

  it('lists the facts a document touches, with how', async () => {
    const able = await analysisOf('ABLE');
    expect(evidenceFacts(able, 'E-002').map(({ fact, stance }) => [fact.ref, stance])).toEqual([
      ['A1', 'supports'],
      ['A3', 'supports'],
      ['A4', 'supports'],
      ['A5', 'contradicts'],
      ['A6', 'partial'],
    ]);
    // The Discharge Summary only partly supports the restrictions.
    expect(evidenceFacts(able, 'E-001').find(({ fact }) => fact.ref === 'A5')?.stance).toBe(
      'partial',
    );
  });
});
