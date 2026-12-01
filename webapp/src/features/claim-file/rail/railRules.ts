/**
 * Right-rail rules (docs/03 §12; DI-FR-RL-03 … 09; prototype prototype-new.js 1800–1850,
 * 2025–2046, 2300–2316, 3250–3258).
 */
import type { EvidenceRow, Issue, ReflectionSummary, RqQuestion, RqStatus } from '@/types/models';

/** The step is complete: the rail shows how the adjudicator proceeded instead of the link. */
const DONE: readonly RqStatus[] = ['received', 'handled', 'proceeded', 'closed'];
export const isStepDone = (status: RqStatus) => DONE.includes(status);

export interface WidgetQuestion {
  readonly question: RqQuestion;
  /** Never sent and the step is complete (e.g. Skip Questions): shown faded, as in the prototype. */
  readonly faded: boolean;
}

/**
 * The questions the Reflection Questions widget lists: the suggested ones until something is
 * sent or recorded, then only the sent and answered ones (every round).
 */
export function widgetQuestions(reflection: ReflectionSummary): WidgetQuestion[] {
  const asked = reflection.rounds.flatMap((round) => round.questions);
  if (asked.length > 0) return asked.map((question) => ({ question, faded: false }));
  const faded = isStepDone(reflection.status);
  return reflection.suggested.map((question) => ({ question, faded }));
}

/** "How we proceeded" — only once the step is complete and the server says how. */
export function howProceeded(reflection: ReflectionSummary): ReflectionSummary['howProceeded'] {
  return isStepDone(reflection.status) ? reflection.howProceeded : null;
}

/** "2 of 3 received · 1 gap". */
export function evidenceSummary(rows: readonly EvidenceRow[]) {
  const gaps = rows.filter((row) => !row.complete).length;
  return { received: rows.length - gaps, total: rows.length, gaps };
}

export type NoteTagKind = 'general' | 'decision' | 'issue' | 'other';

/** A note's tag: General, Decision, or the issue it belongs to (by its area). */
export function noteTag(
  tag: string,
  issues: readonly Pick<Issue, 'area' | 'label'>[],
): { readonly kind: NoteTagKind; readonly label: string | null; readonly area: string | null } {
  if (tag === 'general') return { kind: 'general', label: null, area: null };
  if (tag === 'decision') return { kind: 'decision', label: null, area: null };
  const issue = issues.find((item) => item.area === tag);
  return issue
    ? { kind: 'issue', label: issue.label, area: issue.area }
    : { kind: 'other', label: tag, area: null };
}
