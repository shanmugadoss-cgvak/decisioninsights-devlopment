/**
 * Rules of the Overview Conversation tab (DI-FR-OV-11, -12; prototype prototype-new.js
 * 1546–1604): fact counts, the issue filter and the highlighted words.
 */
import type { Turn } from '@/types/models';

/** The issues of the conversation, in the prototype's chip order. */
export const ISSUES = ['ABLE', 'AVAILABLE', 'REFUSAL'] as const;
export type IssueArea = (typeof ISSUES)[number];
export type FactFilter = 'all' | IssueArea;

export function isIssueArea(value: string): value is IssueArea {
  return (ISSUES as readonly string[]).includes(value);
}

/** Facts per chip: All, then each issue. */
export function factCounts(turns: readonly Turn[]): Record<FactFilter, number> {
  const facts = turns.flatMap((turn) => turn.facts);
  return {
    all: facts.length,
    ABLE: facts.filter((fact) => fact.issue === 'ABLE').length,
    AVAILABLE: facts.filter((fact) => fact.issue === 'AVAILABLE').length,
    REFUSAL: facts.filter((fact) => fact.issue === 'REFUSAL').length,
  };
}

/** Claimant answers that have facts ("17 facts from 12 answers"). */
export function answersWithFacts(turns: readonly Turn[]): Turn[] {
  return turns.filter((turn) => turn.sender === 'claimant' && turn.facts.length > 0);
}

/** An answer is dimmed when a chip is chosen and it has none of that issue's facts. */
export function isDimmed(turn: Turn, filter: FactFilter): boolean {
  return filter !== 'all' && !turn.facts.some((fact) => fact.issue === filter);
}

export interface TextPart {
  readonly text: string;
  /** The issue of a highlighted part ('' when the highlight names none); null for plain text. */
  readonly issue: string | null;
}

/**
 * Splits an answer into plain and highlighted parts from character ranges. Ranges are
 * clamped to the text; overlapping or reversed ranges are skipped. The result is plain
 * text only — it is rendered as React text, never as HTML.
 */
export function splitHighlights(
  text: string,
  highlights: readonly { readonly start: number; readonly end: number; readonly issue?: string }[],
): TextPart[] {
  const parts: TextPart[] = [];
  let cursor = 0;
  const sorted = [...highlights].sort((a, b) => a.start - b.start);
  for (const { start, end, issue } of sorted) {
    const from = Math.max(0, Math.min(start, text.length));
    const to = Math.max(0, Math.min(end, text.length));
    if (from < cursor || to <= from) continue;
    if (from > cursor) parts.push({ text: text.slice(cursor, from), issue: null });
    parts.push({ text: text.slice(from, to), issue: issue ?? '' });
    cursor = to;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), issue: null });
  return parts;
}
