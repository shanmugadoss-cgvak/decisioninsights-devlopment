/**
 * The per-issue decision rules (docs/03 §10; DI-FR-DC-04 … -16; prototype-new.js 3643–3700,
 * 3766–3805). Pure functions: the screens build their texts from what these return.
 */
import type {
  DecisionDraft,
  Flag,
  Issue,
  IssueDraft,
  IssueDraftEdit,
  OverrideDecision,
} from '@/types/models';
import { subIssueRule } from '../eligibility/issueRules';

/** The AI's values as the Accept cards show them. */
export interface AiValues {
  /** The AI sub type; null when the AI found no issue ("No issue"). */
  readonly subtype: string | null;
  /**
   * The AI decision as Accept Decision saves it: "No issue found" saves as Clear (DI-FR-DC-05);
   * null when the AI gave no recommendation (insufficient basis), so one has to be chosen.
   */
  readonly decision: OverrideDecision | null;
}

export function aiValues(
  issue: Pick<Issue, 'claimantAnswer' | 'aiFinding' | 'subtype' | 'recommendation'>,
): AiValues {
  const view = subIssueRule(issue);
  if (view.insufficientBasis) return { subtype: null, decision: null };
  if (view.subtype.kind === 'subtype') {
    return { subtype: view.subtype.label, decision: view.decision ?? 'clear' };
  }
  return { subtype: null, decision: 'clear' };
}

export type MissingStep = 'subtype' | 'decision' | 'reasoning';

/** What Submit will save for an issue, and what is still missing (DI-FR-DC-14, -15). */
export interface IssueChoice {
  /** null: no sub type chosen yet; `{ label: null }`: the AI's "No issue". */
  readonly subtype: { readonly label: string | null } | null;
  /** null: no decision chosen yet. */
  readonly decision: OverrideDecision | null;
  /** The adjudicator changed the AI sub type or decision. */
  readonly override: boolean;
  readonly missing: readonly MissingStep[];
}

export function issueChoice(ai: AiValues, edit: IssueDraftEdit): IssueChoice {
  const override = !edit.acceptSubtype || !edit.acceptDecision;
  const subtype = edit.acceptSubtype
    ? { label: ai.subtype }
    : edit.subtype
      ? { label: edit.subtype.label }
      : null;
  const decision = edit.acceptDecision ? ai.decision : edit.decision;
  const missing: MissingStep[] = [];
  if (subtype === null) missing.push('subtype');
  if (decision === null) missing.push('decision');
  if (override && edit.yourReasoning.trim() === '') missing.push('reasoning');
  return { subtype, decision, override, missing };
}

/** "a", "a and b", "a, b and c" (the prototype's wording, prototype-new.js 3690). */
export function joinSteps(steps: readonly string[], and: string): string {
  if (steps.length <= 1) return steps[0] ?? '';
  return `${steps.slice(0, -1).join(', ')} ${and} ${steps[steps.length - 1] ?? ''}`;
}

/** The draft fields the autosave sends. */
export function editOf(draft: IssueDraft): IssueDraftEdit {
  return {
    acceptSubtype: draft.acceptSubtype,
    acceptDecision: draft.acceptDecision,
    subtype: draft.subtype,
    decision: draft.decision,
    yourReasoning: draft.yourReasoning,
    determinationText: draft.determinationText,
  };
}

/**
 * Ticking or unticking a box (DI-FR-DC-06 … -08). Ticking again restores the AI value (the
 * override is dropped); on a "No issue" issue, unticking Accept Subtype also unticks Accept
 * Decision, since a new sub type means there is an issue to decide.
 */
export function toggleAccept(
  edit: IssueDraftEdit,
  ai: AiValues,
  box: 'subtype' | 'decision',
  checked: boolean,
): IssueDraftEdit {
  if (box === 'decision') {
    return { ...edit, acceptDecision: checked, decision: checked ? null : edit.decision };
  }
  const untickDecision = !checked && ai.decision === 'clear' && edit.acceptDecision;
  return {
    ...edit,
    acceptSubtype: checked,
    subtype: checked ? null : edit.subtype,
    ...(untickDecision ? { acceptDecision: false, decision: null } : {}),
  };
}

/** How many issues are still to be submitted once this draft is saved. */
export function issuesLeft(draft: DecisionDraft): number {
  return draft.issues.filter((issue) => issue.submittedAt === null).length;
}

/**
 * What Complete finds (DI-FR-CP-02 … -05; prototype-new.js 1758–1777): no issue submitted,
 * some still pending (in screen order), or every issue submitted.
 */
export type CompleteCheck =
  | { readonly kind: 'none'; readonly first: Issue }
  | { readonly kind: 'pending'; readonly issues: readonly Issue[] }
  | { readonly kind: 'ready' };

export function completeCheck(issues: readonly Issue[], draft: DecisionDraft): CompleteCheck {
  const submitted = (issue: Issue) =>
    draft.issues.find((item) => item.area === issue.area)?.submittedAt != null;
  const pending = issues.filter((issue) => !submitted(issue));
  const [first] = pending;
  if (!first) return { kind: 'ready' };
  if (pending.length === issues.length) return { kind: 'none', first };
  return { kind: 'pending', issues: pending };
}

/** Each issue's saved outcome, for the "Decision completed — …" message (DI-FR-CP-06). */
export function completedOutcomes(
  issues: readonly Issue[],
  draft: DecisionDraft,
): {
  readonly name: string;
  readonly outcome: IssueDraft['outcome'];
  readonly override: boolean;
}[] {
  return issues.map((issue) => {
    const saved = draft.issues.find((item) => item.area === issue.area);
    return {
      name: issue.shortLabel,
      outcome: saved?.outcome ?? null,
      override: saved?.override ?? false,
    };
  });
}

/** Open High-severity flags: a warning in the confirmation, never a block (DI-FR-CP-08, Q6). */
export function openHighFlags(flags: readonly Flag[] | undefined): number {
  return (flags ?? []).filter((flag) => flag.severity === 'high' && flag.state === 'open').length;
}
