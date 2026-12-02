/**
 * Document viewer rules (docs/03 §14.1; DI-FR-DV-01 … 04): which view a document gets, and
 * the zoom steps.
 */
import type { ClaimDocument } from '@/types/models';

export type ViewerKind = 'pdf' | 'image' | 'transcript' | 'other';

/** The transcript is shown from the conversation; PDFs and images from their file. */
export function viewerKind(document: Pick<ClaimDocument, 'kind' | 'mimeType'>): ViewerKind {
  if (document.kind === 'transcript') return 'transcript';
  if (document.mimeType === 'application/pdf') return 'pdf';
  if (document.mimeType.startsWith('image/')) return 'image';
  return 'other';
}

export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 3;
export const ZOOM_STEP = 0.25;

/** The next zoom level in a direction, kept within 50–300 %. */
export function nextZoom(scale: number, direction: 1 | -1): number {
  const next = Math.round((scale + direction * ZOOM_STEP) / ZOOM_STEP) * ZOOM_STEP;
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, next));
}
