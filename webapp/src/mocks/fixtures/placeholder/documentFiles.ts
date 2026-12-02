// PLACEHOLDER content — fictional sample files for the document viewer (docs/03 §14.1).
//
// The prototype has no document files. These small, real PDFs carry the prototype's own sample
// sentences (the document extracts of js/ai-analysis-brief.js 39–44), so what the viewer shows
// matches the claim. The Hospital Discharge Summary has two pages, to try page navigation. The
// Work Search Record is drawn as a simple form image.

const PAGES: Record<string, readonly (readonly string[])[]> = {
  'doc-hds': [
    [
      'HOSPITAL DISCHARGE SUMMARY',
      '',
      'Patient: Paul Nader',
      'Admitted: 08/03/2026        Discharged: 08/04/2026',
      '',
      'Patient presented to ED on 08/03/2026 following a fall on ice.',
      'X-ray confirms distal radius fracture, right wrist.',
      'Admitted for observation; discharged 08/04/2026 in stable condition.',
      'Cast applied.',
    ],
    [
      'DISCHARGE INSTRUCTIONS',
      '',
      'Keep the cast dry. Elevate the right wrist when resting.',
      'Follow-up for cast removal scheduled 09/03/2026.',
      '',
      'Sample document for the DecisionInsights prototype (fictional).',
    ],
  ],
  'doc-note': [
    [
      "DOCTOR'S NOTE - WORK STATUS",
      '',
      'Patient: Paul Nader',
      '',
      'Patient may return to work on light duty effective 08/05/2026.',
      'Follow-up for cast removal scheduled 09/03/2026.',
    ],
  ],
  'doc-schedule': [
    [
      'SCHEDULE CONFIRMATION',
      '',
      'Scheduled shifts for week ending 08/08/2026: Wed 08/05, Thu 08/06, Fri 08/07.',
      'Claimant confirmed all shifts; no shifts missed.',
    ],
  ],
  'doc-employer': [
    [
      'EMPLOYER RESPONSE',
      '',
      'No offer of work was made to the claimant during the week ending 08/08/2026.',
      'The claimant did not refuse any work.',
      'Availability after 08/05 was not addressed.',
    ],
  ],
  'doc-transcript': [
    ['CONVERSATION TRANSCRIPT', '', 'The transcript is shown from the claim conversation.'],
  ],
};

const WORK_SEARCH_ROWS = [
  ['08/06/2026', 'Applied', 'Retail associate, Hartley Stores', 'No offer'],
  ['08/07/2026', 'Inquiry', 'Front desk, Bayview Clinic', 'No offer'],
] as const;

/** PDF text: escape ( ) \ and keep to Latin-1 (the standard Helvetica font). */
const pdfText = (line: string) =>
  line
    .replace(/[–—]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7e]/g, '?')
    .replace(/([()\\])/g, '\\$1');

/** A minimal, valid PDF (US Letter, Helvetica 12 pt), one page per entry. */
export function samplePdf(pages: readonly (readonly string[])[]): Uint8Array<ArrayBuffer> {
  const objects: string[] = [];
  const pageIds = pages.map((_, index) => 4 + index * 2);
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${String(id)} 0 R`).join(' ')}] /Count ${String(pages.length)} >>`;
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
  pages.forEach((lines, index) => {
    const pageId = pageIds[index] ?? 0;
    const content = [
      'BT',
      '/F1 12 Tf',
      '16 TL',
      '72 720 Td',
      ...lines.map((line, row) => `${row === 0 ? '' : 'T* '}(${pdfText(line)}) Tj`),
      'ET',
    ].join('\n');
    objects[pageId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${String(pageId + 1)} 0 R >>`;
    objects[pageId + 1] = `<< /Length ${String(content.length)} >>\nstream\n${content}\nendstream`;
  });
  let body = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = body.length;
    body += `${String(id)} 0 obj\n${objects[id] ?? ''}\nendobj\n`;
  }
  const xref = body.length;
  body += `xref\n0 ${String(objects.length)}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id += 1) {
    body += `${String(offsets[id] ?? 0).padStart(10, '0')} 00000 n \n`;
  }
  body += `trailer\n<< /Size ${String(objects.length)} /Root 1 0 R >>\nstartxref\n${String(xref)}\n%%EOF\n`;
  return new TextEncoder().encode(body);
}

/** A 1 × 1 transparent PNG, used where no canvas exists (unit tests). */
const TINY_PNG = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  ),
  (ch) => ch.charCodeAt(0),
);

/** The Work Search Record as a simple form image (PNG). */
async function workSearchImage(): Promise<Blob> {
  if (typeof document === 'undefined' || !('getContext' in HTMLCanvasElement.prototype)) {
    return new Blob([TINY_PNG], { type: 'image/png' });
  }
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 420;
  const context = canvas.getContext('2d');
  if (!context) return new Blob([TINY_PNG], { type: 'image/png' });
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#0f172a';
  context.font = 'bold 28px sans-serif';
  context.fillText('Work Search Record', 40, 64);
  context.font = '18px sans-serif';
  context.fillStyle = '#475569';
  context.fillText('Claimant: Paul Nader  ·  Week ending 08/08/2026', 40, 100);
  const columns = [40, 200, 330, 720];
  context.fillStyle = '#e2e8f0';
  context.fillRect(30, 130, 840, 44);
  context.fillStyle = '#0f172a';
  context.font = 'bold 18px sans-serif';
  ['Date', 'Contact', 'Employer and job', 'Result'].forEach((title, index) => {
    context.fillText(title, columns[index] ?? 0, 159);
  });
  context.font = '18px sans-serif';
  WORK_SEARCH_ROWS.forEach((row, rowIndex) => {
    const y = 214 + rowIndex * 56;
    context.strokeStyle = '#cbd5e1';
    context.strokeRect(30, y - 34, 840, 56);
    row.forEach((cell, index) => {
      context.fillText(cell, columns[index] ?? 0, y);
    });
  });
  context.fillStyle = '#64748b';
  context.font = 'italic 15px sans-serif';
  context.fillText('Sample document for the DecisionInsights prototype (fictional).', 40, 380);
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      resolve(blob ?? new Blob([TINY_PNG], { type: 'image/png' }));
    }, 'image/png');
  });
}

/** The file of a sample document, or null for an unknown ID. */
export async function sampleDocumentFile(documentId: string): Promise<Blob | null> {
  if (documentId === 'doc-work-search') return workSearchImage();
  const pages = PAGES[documentId];
  if (!pages) return null;
  return new Blob([samplePdf(pages)], { type: 'application/pdf' });
}
