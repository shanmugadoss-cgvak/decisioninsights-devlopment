/**
 * Analysis rules (docs/03 §8; DI-FR-AN-01, -04, -07, -10, -11; prototype
 * js/ai-analysis-brief.js 132–247): the summary counts, the trace path of a fact and what each
 * quote or document touches.
 */
import type {
  AnalysisEvidence,
  AnalysisFact,
  AnalysisFinding,
  AnalysisMessage,
  AnalysisPolicy,
  EvidenceStance,
  IssueAnalysis,
} from '@/types/models';

export interface AnalysisSummary {
  readonly established: number;
  readonly facts: number;
  readonly findings: number;
  /** Distinct policies cited by the findings. */
  readonly policies: number;
}

/** "4/7 facts established" · "4 findings · 3 policies cited". */
export function analysisSummary(analysis: IssueAnalysis): AnalysisSummary {
  return {
    established: analysis.facts.filter((fact) => fact.status === 'established').length,
    facts: analysis.facts.length,
    findings: analysis.findings.length,
    policies: new Set(analysis.findings.map((finding) => finding.policyId)).size,
  };
}

/** What a trace link opens in the drawer. */
export type TraceTarget =
  | { readonly kind: 'finding'; readonly id: string }
  | { readonly kind: 'fact'; readonly id: string }
  | { readonly kind: 'message'; readonly id: string }
  | { readonly kind: 'evidence'; readonly id: string }
  | { readonly kind: 'policy'; readonly id: string };

/** One step of a trace path: Fact → Conversation → Evidence → Policy clause. */
export type TraceStep =
  | { readonly kind: 'fact'; readonly id: string }
  | { readonly kind: 'message'; readonly id: string }
  | { readonly kind: 'evidence'; readonly id: string; readonly contradicts: boolean }
  | { readonly kind: 'policy'; readonly id: string };

/** A step's key, e.g. "policy:POL-AB-001" (what a summary chip jumps to). */
export const stepKey = (step: Pick<TraceStep, 'kind' | 'id'>) => `${step.kind}:${step.id}`;

export function stanceOf(fact: AnalysisFact, evidenceId: string): EvidenceStance | null {
  return fact.stances.find((item) => item.evidenceId === evidenceId)?.stance ?? null;
}

/**
 * The trace path of one related fact of a finding: the fact, the claimant's answers behind it,
 * its documents (marked when they contradict it), then the finding's policy.
 */
export function tracePath(fact: AnalysisFact, finding: AnalysisFinding): TraceStep[] {
  return [
    { kind: 'fact', id: fact.ref },
    ...fact.messageIds.map((id) => ({ kind: 'message' as const, id })),
    ...fact.evidenceIds.map((id) => ({
      kind: 'evidence' as const,
      id,
      contradicts: stanceOf(fact, id) === 'contradicts',
    })),
    { kind: 'policy', id: finding.policyId },
  ];
}

/** The fact a finding's trace opens on: the AI's lead fact, else the first related fact. */
export function leadFact(finding: AnalysisFinding): string {
  return finding.factRefs.includes(finding.leadFactRef)
    ? finding.leadFactRef
    : (finding.factRefs[0] ?? finding.leadFactRef);
}

/** The facts a claimant answer supports. */
export function messageFacts(analysis: IssueAnalysis, messageId: string): AnalysisFact[] {
  return analysis.facts.filter((fact) => fact.messageIds.includes(messageId));
}

/** The facts a document touches, with how (supports / contradicts / partly supports). */
export function evidenceFacts(
  analysis: IssueAnalysis,
  evidenceId: string,
): { readonly fact: AnalysisFact; readonly stance: EvidenceStance | null }[] {
  return analysis.facts
    .filter((fact) => fact.evidenceIds.includes(evidenceId) || stanceOf(fact, evidenceId) !== null)
    .map((fact) => ({ fact, stance: stanceOf(fact, evidenceId) }));
}

/** Lookups by id; undefined when the package does not include the item. */
export const findFact = (analysis: IssueAnalysis, ref: string): AnalysisFact | undefined =>
  analysis.facts.find((fact) => fact.ref === ref);
export const findFinding = (analysis: IssueAnalysis, id: string): AnalysisFinding | undefined =>
  analysis.findings.find((finding) => finding.id === id);
export const findMessage = (analysis: IssueAnalysis, id: string): AnalysisMessage | undefined =>
  analysis.messages.find((message) => message.id === id);
export const findEvidence = (analysis: IssueAnalysis, id: string): AnalysisEvidence | undefined =>
  analysis.evidence.find((item) => item.id === id);
export const findPolicy = (analysis: IssueAnalysis, id: string): AnalysisPolicy | undefined =>
  analysis.policies.find((policy) => policy.id === id);
