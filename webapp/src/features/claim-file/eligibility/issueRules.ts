/**
 * Eligibility rules (docs/02 §4.5; DI-FR-EL-03, -06). The same sub-issue and recommendation
 * rule is used by the Eligibility rows, the issue Conclusion and the Decision rows (M10).
 */
import type { ClaimDocument, Issue, Turn } from '@/types/models';

export interface IssueView {
  /** The sub type shown on the row: the AI's sub type, or "no issue". */
  readonly subtype:
    { readonly kind: 'subtype'; readonly label: string } | { readonly kind: 'none' };
  /** Allow / Deny, only when the claimant's answer and the AI finding differ. */
  readonly decision: 'allow' | 'deny' | null;
  /** The package reported INSUFFICIENT_BASIS: no recommendation is suggested (Spec §5.7). */
  readonly insufficientBasis: boolean;
}

/**
 * Sub-issue and recommendation rule:
 * - claimant answer = AI finding → "No issue", no recommendation;
 * - claimant answer ≠ AI finding → the sub type, with Allow / Deny;
 * - insufficient basis → "No recommendation — insufficient basis", no Allow / Deny.
 */
export function subIssueRule(
  issue: Pick<Issue, 'claimantAnswer' | 'aiFinding' | 'subtype' | 'recommendation'>,
): IssueView {
  if (issue.recommendation === 'insufficient_basis') {
    return { subtype: { kind: 'none' }, decision: null, insufficientBasis: true };
  }
  const differ =
    issue.claimantAnswer !== null &&
    issue.aiFinding !== null &&
    issue.claimantAnswer !== issue.aiFinding;
  if (!differ || !issue.subtype) {
    return { subtype: { kind: 'none' }, decision: null, insufficientBasis: false };
  }
  const decision =
    issue.recommendation === 'allow' || issue.recommendation === 'deny'
      ? issue.recommendation
      : null;
  return {
    subtype: { kind: 'subtype', label: issue.subtype.label },
    decision,
    insufficientBasis: false,
  };
}

export type ConfidenceTone = 'high' | 'medium' | 'low';

/** Green from 80 %, amber 60–79 %, red below 60 % (DI-FR-EL-06). */
export function confidenceTone(percent: number): ConfidenceTone {
  if (percent >= 80) return 'high';
  if (percent >= 60) return 'medium';
  return 'low';
}

/**
 * The issue's own answers: its turns in order, each claimant answer keeping only this
 * issue's facts and highlights (DI-FR-EL-09).
 */
export function issueTurns(
  turns: readonly Turn[],
  issue: Pick<Issue, 'area' | 'conversationTurnIds'>,
): Turn[] {
  const ids = new Set(issue.conversationTurnIds);
  return turns
    .filter((turn) => ids.has(turn.id))
    .map((turn) => ({
      ...turn,
      facts: turn.facts.filter((fact) => fact.issue === issue.area),
      highlights: turn.highlights.filter((highlight) => highlight.issue === issue.area),
    }));
}

/** The issue's documents, each once, in the claim's document order (DI-FR-EL-10). */
export function issueDocuments(
  documents: readonly ClaimDocument[],
  issue: Pick<Issue, 'documentIds'>,
): ClaimDocument[] {
  const ids = new Set(issue.documentIds);
  return documents.filter((document) => ids.has(document.id));
}
