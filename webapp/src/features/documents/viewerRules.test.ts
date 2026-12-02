import { describe, expect, it } from 'vitest';
import { nextZoom, viewerKind, ZOOM_MAX, ZOOM_MIN } from './viewerRules';

describe('document viewer rules (docs/03 §14.1; DI-FR-DV-02 … 04)', () => {
  it.each([
    [{ kind: 'upload', mimeType: 'application/pdf' }, 'pdf'],
    [{ kind: 'upload', mimeType: 'image/png' }, 'image'],
    [{ kind: 'upload', mimeType: 'image/jpeg' }, 'image'],
    // The transcript is shown from the conversation, whatever its file type.
    [{ kind: 'transcript', mimeType: 'application/pdf' }, 'transcript'],
    [{ kind: 'upload', mimeType: 'application/zip' }, 'other'],
  ] as const)('%o is shown as %s', (document, kind) => {
    expect(viewerKind(document)).toBe(kind);
  });

  it('zooms in 25 % steps between 50 % and 300 %', () => {
    expect(nextZoom(1, 1)).toBe(1.25);
    expect(nextZoom(1, -1)).toBe(0.75);
    expect(nextZoom(ZOOM_MAX, 1)).toBe(ZOOM_MAX);
    expect(nextZoom(ZOOM_MIN, -1)).toBe(ZOOM_MIN);
    // From a fit-to-width zoom, the next step lands on the 25 % grid.
    expect(nextZoom(1.3, 1)).toBe(1.5);
    expect(nextZoom(0.33, -1)).toBe(ZOOM_MIN);
  });
});
