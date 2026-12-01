import { describe, expect, it } from 'vitest';
import { createMockClaimsService } from '@/mocks/services/claims.mock';
import { answersWithFacts } from '../overview/conversationRules';
import { confidenceTone, issueDocuments, issueTurns, subIssueRule } from './issueRules';

const NOW = new Date('2026-09-04T14:00:00Z');
const PAUL = 'CLM-2024-0520-001234';
const service = () =>
  createMockClaimsService({ latencyMs: 0, now: () => NOW, timeZone: 'America/New_York' });

const SUBTYPE = { code: 1, label: 'Illness or Injury' };

describe('sub-issue and recommendation rule (docs/02 §4.5, DI-FR-EL-03)', () => {
  it.each([
    [true, true, 'no_issue', { kind: 'none' }, null],
    [false, false, 'no_issue', { kind: 'none' }, null],
    [true, false, 'deny', { kind: 'subtype', label: 'Illness or Injury' }, 'deny'],
    [false, true, 'allow', { kind: 'subtype', label: 'Illness or Injury' }, 'allow'],
  ] as const)(
    'claimant %s, AI %s → %s',
    (claimantAnswer, aiFinding, recommendation, subtype, decision) => {
      expect(subIssueRule({ claimantAnswer, aiFinding, subtype: SUBTYPE, recommendation })).toEqual(
        { subtype, decision, insufficientBasis: false },
      );
    },
  );

  it('suggests nothing when the basis is insufficient', () => {
    expect(
      subIssueRule({
        claimantAnswer: true,
        aiFinding: false,
        subtype: SUBTYPE,
        recommendation: 'insufficient_basis',
      }),
    ).toEqual({ subtype: { kind: 'none' }, decision: null, insufficientBasis: true });
  });

  it('shows "No issue" when an answer is missing or the answers differ without a sub type', () => {
    expect(
      subIssueRule({
        claimantAnswer: null,
        aiFinding: false,
        subtype: SUBTYPE,
        recommendation: 'deny',
      }),
    ).toMatchObject({ subtype: { kind: 'none' }, decision: null });
    expect(
      subIssueRule({
        claimantAnswer: true,
        aiFinding: false,
        subtype: null,
        recommendation: 'deny',
      }),
    ).toMatchObject({ subtype: { kind: 'none' }, decision: null });
  });

  it('gives the sample rows of the prototype', async () => {
    const claim = await service().get(PAUL);
    expect(
      claim.issues.map((issue) => {
        const view = subIssueRule(issue);
        return [
          issue.label,
          view.decision,
          view.subtype.kind === 'subtype' ? view.subtype.label : 'none',
          issue.confidence,
        ];
      }),
    ).toEqual([
      ['Able To Work', 'deny', 'Illness or Injury', 98],
      ['Available For Work', null, 'none', 94],
      ['Work Refusal', null, 'none', 88],
    ]);
  });
});

describe('confidence tone (DI-FR-EL-06)', () => {
  it.each([
    [100, 'high'],
    [80, 'high'],
    [79, 'medium'],
    [60, 'medium'],
    [59, 'low'],
    [0, 'low'],
  ] as const)('%i %% is %s', (percent, tone) => {
    expect(confidenceTone(percent)).toBe(tone);
  });
});

describe('per-issue conversation and documents (DI-FR-EL-09, -10)', () => {
  it("keeps only each issue's answers, facts and highlights", async () => {
    const claims = service();
    const claim = await claims.get(PAUL);
    const turns = await claims.getConversation(PAUL);
    const counts = claim.issues.map((issue) => {
      const own = issueTurns(turns, issue);
      for (const turn of own) {
        expect(turn.facts.every((fact) => fact.issue === issue.area)).toBe(true);
        expect(turn.highlights.every((highlight) => highlight.issue === issue.area)).toBe(true);
      }
      const answers = answersWithFacts(own);
      return [answers.reduce((sum, turn) => sum + turn.facts.length, 0), answers.length];
    });
    // As the prototype: "6 facts from 4 answers", "3 facts from 3 answers", "5 facts from 4 answers".
    expect(counts).toEqual([
      [6, 4],
      [3, 3],
      [5, 4],
    ]);
    // The full conversation is not changed.
    expect(turns.filter((turn) => turn.sender === 'claimant')).toHaveLength(12);
  });

  it("lists each issue's documents once, in the claim's order", async () => {
    const claims = service();
    const claim = await claims.get(PAUL);
    const documents = await claims.listDocuments(PAUL);
    expect(
      claim.issues.map((issue) =>
        issueDocuments(documents, issue).map((document) => document.fileName),
      ),
    ).toEqual([
      ['Hospital Discharge Summary.pdf', "Doctor's Note.pdf"],
      ['Conversation Transcript.pdf', 'Schedule Confirmation.pdf'],
      ['Work Search Record.png', 'Employer Response.pdf'],
    ]);
    expect(issueDocuments(documents, { documentIds: ['missing'] })).toEqual([]);
  });
});
