import { describe, expect, it } from 'vitest';
import { toTurn } from '@/api/mappers/claims';
import { conversation } from '@/mocks/fixtures/placeholder/conversation';
import type { Turn } from '@/types/models';
import { formatFileSize, formatTimestamp } from '@/utils/format';
import { answersWithFacts, factCounts, isDimmed, splitHighlights } from './conversationRules';

const turns: Turn[] = conversation('2026-09-03T13:00:00.000Z', 'America/New_York').map(toTurn);

describe('Conversation rules (DI-FR-OV-11, -12)', () => {
  it('counts the prototype facts: 17 from 12 answers, 7 / 4 / 6 per issue', () => {
    expect(factCounts(turns)).toEqual({ all: 17, ABLE: 7, AVAILABLE: 4, REFUSAL: 6 });
    expect(answersWithFacts(turns)).toHaveLength(12);
    expect(turns).toHaveLength(24);
  });

  it('dims answers without the chosen issue, never with All', () => {
    const transport = turns.find((turn) => turn.text.startsWith('Yes, I had transportation'));
    if (!transport) throw new Error('Fixture missing.');
    expect(isDimmed(transport, 'all')).toBe(false);
    expect(isDimmed(transport, 'AVAILABLE')).toBe(false);
    expect(isDimmed(transport, 'REFUSAL')).toBe(true);
  });

  it('splits an answer into plain and highlighted text', () => {
    const first = turns[1];
    if (!first) throw new Error('Fixture missing.');
    expect(splitHighlights(first.text, first.highlights)).toEqual([
      { text: 'I was ', issue: null },
      { text: 'hospitalized Monday and Tuesday', issue: 'ABLE' },
      { text: '. My doctor cleared me Wednesday morning, and I was ', issue: null },
      { text: 'available after that', issue: 'AVAILABLE' },
      { text: '.', issue: null },
    ]);
  });

  it('skips overlapping, reversed and out-of-range highlights; keeps markup as plain text', () => {
    const text = '<b>Paul</b> said yes';
    expect(
      splitHighlights(text, [
        { start: 0, end: 11, issue: 'ABLE' },
        { start: 5, end: 9, issue: 'REFUSAL' },
        { start: 15, end: 12, issue: 'ABLE' },
        { start: 17, end: 99, issue: 'AVAILABLE' },
      ]),
    ).toEqual([
      { text: '<b>Paul</b>', issue: 'ABLE' },
      { text: ' said ', issue: null },
      { text: 'yes', issue: 'AVAILABLE' },
    ]);
  });

  it('times the turns on the filed date in New York, as the prototype shows them', () => {
    expect(formatTimestamp(turns[0]?.at ?? '')).toBe('09/03/2026 10:14 AM');
    expect(formatTimestamp(turns.at(-1)?.at ?? '')).toBe('09/03/2026 10:18 AM');
  });
});

describe('file sizes (docs/07 §8)', () => {
  it('shows MB with one decimal and KB as a whole number', () => {
    expect(formatFileSize(Math.round(1.8 * 1024 * 1024))).toBe('1.8 MB');
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2 MB');
    expect(formatFileSize(640 * 1024)).toBe('640 KB');
    expect(formatFileSize(10)).toBe('1 KB');
  });
});
