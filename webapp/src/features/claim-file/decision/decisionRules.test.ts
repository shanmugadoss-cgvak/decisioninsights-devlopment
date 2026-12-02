import { describe, expect, it } from 'vitest';
import type { DecisionDraft, Flag, Issue, IssueDraft, IssueDraftEdit } from '@/types/models';
import {
  aiValues,
  completeCheck,
  completedOutcomes,
  editOf,
  issueChoice,
  issuesLeft,
  joinSteps,
  openHighFlags,
  toggleAccept,
  type AiValues,
} from './decisionRules';

const SUBTYPE = { code: 1, label: 'Illness or Injury' };
const ACCEPTED: IssueDraftEdit = {
  acceptSubtype: true,
  acceptDecision: true,
  subtype: null,
  decision: null,
  yourReasoning: '',
  determinationText: 'AI text',
};
const DENY: AiValues = { subtype: 'Illness or Injury', decision: 'deny' };
const NO_ISSUE: AiValues = { subtype: null, decision: 'clear' };

describe('the AI values on the Accept cards (DI-FR-DC-04, -05)', () => {
  it('takes the sub type and recommendation when the answers differ', () => {
    expect(
      aiValues({
        claimantAnswer: true,
        aiFinding: false,
        subtype: SUBTYPE,
        recommendation: 'deny',
      }),
    ).toEqual(DENY);
  });

  it('saves "No issue found" as Clear', () => {
    expect(
      aiValues({
        claimantAnswer: true,
        aiFinding: true,
        subtype: SUBTYPE,
        recommendation: 'allow',
      }),
    ).toEqual(NO_ISSUE);
    // A sub type without an Allow / Deny recommendation is also cleared.
    expect(
      aiValues({
        claimantAnswer: true,
        aiFinding: false,
        subtype: SUBTYPE,
        recommendation: 'no_issue',
      }),
    ).toEqual({ subtype: 'Illness or Injury', decision: 'clear' });
  });

  it('gives no decision when the basis is insufficient', () => {
    expect(
      aiValues({
        claimantAnswer: true,
        aiFinding: false,
        subtype: SUBTYPE,
        recommendation: 'insufficient_basis',
      }),
    ).toEqual({ subtype: null, decision: null });
  });
});

describe('what Submit saves and what is missing (DI-FR-DC-12, -14, -15)', () => {
  it('saves the AI values when both boxes are ticked; nothing is missing', () => {
    expect(issueChoice(DENY, ACCEPTED)).toEqual({
      subtype: { label: 'Illness or Injury' },
      decision: 'deny',
      override: false,
      missing: [],
    });
    expect(issueChoice(NO_ISSUE, ACCEPTED)).toEqual({
      subtype: { label: null },
      decision: 'clear',
      override: false,
      missing: [],
    });
  });

  it('asks for the new decision and reasoning when Accept Decision is unticked', () => {
    const edit = { ...ACCEPTED, acceptDecision: false };
    expect(issueChoice(DENY, edit)).toMatchObject({
      decision: null,
      override: true,
      missing: ['decision', 'reasoning'],
    });
    expect(issueChoice(DENY, { ...edit, decision: 'allow', yourReasoning: '  ' }).missing).toEqual([
      'reasoning',
    ]);
    expect(
      issueChoice(DENY, { ...edit, decision: 'allow', yourReasoning: 'Cleared 08/05.' }),
    ).toEqual({
      subtype: { label: 'Illness or Injury' },
      decision: 'allow',
      override: true,
      missing: [],
    });
  });

  it('asks for all three when both boxes are unticked', () => {
    expect(
      issueChoice(DENY, { ...ACCEPTED, acceptSubtype: false, acceptDecision: false }).missing,
    ).toEqual(['subtype', 'decision', 'reasoning']);
    expect(
      issueChoice(DENY, {
        ...ACCEPTED,
        acceptSubtype: false,
        subtype: { code: 3, label: 'Medical restriction' },
        yourReasoning: 'Restriction, not illness.',
      }),
    ).toMatchObject({ subtype: { label: 'Medical restriction' }, decision: 'deny', missing: [] });
  });

  it('needs a decision chosen when the AI gave none (insufficient basis)', () => {
    const ai: AiValues = { subtype: null, decision: null };
    expect(issueChoice(ai, ACCEPTED).missing).toEqual(['decision']);
  });

  it('joins the steps as the prototype does', () => {
    expect(joinSteps([], 'and')).toBe('');
    expect(joinSteps(['a'], 'and')).toBe('a');
    expect(joinSteps(['a', 'b'], 'and')).toBe('a and b');
    expect(joinSteps(['a', 'b', 'c'], 'and')).toBe('a, b and c');
  });
});

describe('ticking and unticking (DI-FR-DC-06 … -08)', () => {
  it('drops the override when a box is ticked again', () => {
    const changed = {
      ...ACCEPTED,
      acceptSubtype: false,
      acceptDecision: false,
      subtype: { code: 3, label: 'Medical restriction' },
      decision: 'allow' as const,
    };
    expect(toggleAccept(changed, DENY, 'decision', true)).toMatchObject({
      acceptDecision: true,
      decision: null,
      acceptSubtype: false,
    });
    expect(toggleAccept(changed, DENY, 'subtype', true)).toMatchObject({
      acceptSubtype: true,
      subtype: null,
      acceptDecision: false,
      decision: 'allow',
    });
  });

  it('unticks Accept Decision too when Accept Subtype is unticked on a "No issue" issue', () => {
    expect(toggleAccept(ACCEPTED, NO_ISSUE, 'subtype', false)).toMatchObject({
      acceptSubtype: false,
      acceptDecision: false,
      decision: null,
    });
    // Not when the AI found an issue.
    expect(toggleAccept(ACCEPTED, DENY, 'subtype', false)).toMatchObject({
      acceptSubtype: false,
      acceptDecision: true,
    });
  });
});

describe('the draft', () => {
  const issue = (area: string, submittedAt: string | null): IssueDraft => ({
    ...ACCEPTED,
    area,
    aiDeterminationText: 'AI text',
    subtypeOptions: [SUBTYPE],
    reasoningAccepted: false,
    reasoningAdditions: [],
    submittedAt,
    outcome: submittedAt ? 'denied' : null,
    override: false,
  });

  it('keeps only the fields the autosave sends', () => {
    expect(editOf(issue('ABLE', null))).toEqual(ACCEPTED);
  });

  it('counts the issues still to submit', () => {
    const draft: DecisionDraft = {
      version: '2',
      updatedAt: '2026-09-04T14:00:00Z',
      issues: [issue('ABLE', '2026-09-04T14:00:00Z'), issue('AVAILABLE', null), issue('X', null)],
    };
    expect(issuesLeft(draft)).toBe(2);
  });
});

describe('Complete (DI-FR-CP-02 … -08)', () => {
  const issueOf = (area: string, shortLabel: string) => ({ area, shortLabel }) as Issue;
  const ISSUES = [
    issueOf('ABLE', 'Able'),
    issueOf('AVAILABLE', 'Available'),
    issueOf('REFUSAL', 'Work Refusal'),
  ];
  const draftOf = (
    ...saved: (null | { outcome: IssueDraft['outcome']; override?: boolean })[]
  ): DecisionDraft => ({
    version: '3',
    updatedAt: '2026-09-04T14:00:00Z',
    issues: ISSUES.map((issue, index) => {
      const entry = saved[index] ?? null;
      return {
        ...ACCEPTED,
        area: issue.area,
        aiDeterminationText: 'AI text',
        subtypeOptions: [SUBTYPE],
        reasoningAccepted: false,
        reasoningAdditions: [],
        submittedAt: entry ? '2026-09-04T14:00:00Z' : null,
        outcome: entry?.outcome ?? null,
        override: entry?.override ?? false,
      };
    }),
  });

  it('finds nothing submitted, and names the first issue to open', () => {
    expect(completeCheck(ISSUES, draftOf(null, null, null))).toEqual({
      kind: 'none',
      first: ISSUES[0],
    });
  });

  it('lists the pending issues in screen order', () => {
    const check = completeCheck(ISSUES, draftOf({ outcome: 'allowed' }, null, null));
    expect(check).toEqual({ kind: 'pending', issues: [ISSUES[1], ISSUES[2]] });
  });

  it('is ready once every issue is submitted', () => {
    const draft = draftOf({ outcome: 'allowed' }, { outcome: 'cleared' }, { outcome: 'cleared' });
    expect(completeCheck(ISSUES, draft)).toEqual({ kind: 'ready' });
  });

  it('gives each issue its outcome and override for the completed message', () => {
    const draft = draftOf(
      { outcome: 'allowed', override: true },
      { outcome: 'cleared' },
      { outcome: 'cleared' },
    );
    expect(completedOutcomes(ISSUES, draft)).toEqual([
      { name: 'Able', outcome: 'allowed', override: true },
      { name: 'Available', outcome: 'cleared', override: false },
      { name: 'Work Refusal', outcome: 'cleared', override: false },
    ]);
  });

  it('counts only the open High-severity flags (a warning, never a block)', () => {
    const flag = (severity: Flag['severity'], state: Flag['state']): Flag => ({
      id: severity + state,
      severity,
      title: 'Flag',
      text: 'Text',
      state,
      resolution: null,
    });
    expect(
      openHighFlags([
        flag('high', 'open'),
        flag('high', 'resolved'),
        flag('medium', 'open'),
        flag('high', 'open'),
      ]),
    ).toBe(2);
    expect(openHighFlags(undefined)).toBe(0);
  });
});
