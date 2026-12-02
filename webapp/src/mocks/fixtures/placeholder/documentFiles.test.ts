import { describe, expect, it } from 'vitest';
import { sampleDocumentFile, samplePdf } from './documentFiles';

const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

describe('sample document files (PLACEHOLDER, fictional)', () => {
  it('builds a valid PDF: header, page count, cross-reference offsets and end marker', () => {
    const pdf = text(samplePdf([['Page one (a)'], ['Page two \\ b']]));
    expect(pdf.startsWith('%PDF-1.4\n')).toBe(true);
    expect(pdf).toContain('/Count 2');
    expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true);
    // Brackets and backslashes are escaped in PDF strings.
    expect(pdf).toContain('(Page one \\(a\\)) Tj');
    expect(pdf).toContain('(Page two \\\\ b) Tj');
    // Each cross-reference entry points at the start of its object.
    const xref = pdf.slice(pdf.indexOf('xref\n'));
    const offsets = [...xref.matchAll(/^(\d{10}) 00000 n $/gm)].map((match) => Number(match[1]));
    expect(offsets.length).toBeGreaterThan(0);
    offsets.forEach((offset, index) => {
      expect(pdf.slice(offset).startsWith(`${String(index + 1)} 0 obj`)).toBe(true);
    });
    const startxref = Number(/startxref\n(\d+)/.exec(pdf)?.[1]);
    expect(pdf.slice(startxref).startsWith('xref')).toBe(true);
  });

  it('serves the two-page discharge summary, the image, and nothing for an unknown ID', async () => {
    const summary = await sampleDocumentFile('doc-hds');
    if (!summary) throw new Error('Sample missing.');
    expect(summary.type).toBe('application/pdf');
    expect(text(new Uint8Array(await summary.arrayBuffer()))).toContain('/Count 2');
    expect((await sampleDocumentFile('doc-work-search'))?.type).toBe('image/png');
    expect(await sampleDocumentFile('doc-unknown')).toBeNull();
  });
});
