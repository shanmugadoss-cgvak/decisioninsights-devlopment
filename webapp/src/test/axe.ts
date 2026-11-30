import axe from 'axe-core';
import { expect } from 'vitest';

/** WCAG 2.2 Level AA rule tags (docs/09 §11.1, CMP-A11Y-*). */
export const WCAG_22_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/**
 * Runs axe-core against a rendered component.
 *
 * jsdom does not lay out or paint, so colour contrast cannot be measured here;
 * contrast is checked in the Playwright accessibility tests in a real browser.
 */
export async function expectNoAxeViolations(container: Element): Promise<void> {
  const results = await axe.run(container, {
    runOnly: { type: 'tag', values: WCAG_22_AA_TAGS },
    rules: { 'color-contrast': { enabled: false } },
  });
  const summary = results.violations.map(
    (v) => `${v.id} (${v.impact ?? 'unknown'}): ${v.help} — ${String(v.nodes.length)} node(s)`,
  );
  expect(summary).toEqual([]);
}
