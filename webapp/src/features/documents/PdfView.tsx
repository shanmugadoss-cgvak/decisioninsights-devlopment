import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/TextLayer.css';
// The pdf.js worker is served from this app, never a CDN (docs/04 §4, docs/08 SR-3).
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

/**
 * pdf.js settings: no "eval" (closes CVE-2024-4367 together with the fixed version) and no
 * PDF scripting; links stay inactive because the annotation layer is off.
 */
const PDF_OPTIONS = { isEvalSupported: false, enableXfa: false } as const;

/**
 * A PDF drawn in the app (DI-FR-DV-02; react-pdf over pdf.js, loaded with the viewer). The
 * text layer keeps the text selectable and readable by screen readers.
 */
export function PdfView({
  file,
  page,
  scale,
  fitWidth,
  onPages,
  onBaseWidth,
  onFailed,
  loading,
}: {
  readonly file: Blob;
  readonly page: number;
  readonly scale: number;
  /** Width in pixels when Fit to width is on; null for the zoom scale. */
  readonly fitWidth: number | null;
  readonly onPages: (pages: number) => void;
  /** The page's own width at 100 %. */
  readonly onBaseWidth: (width: number) => void;
  readonly onFailed: () => void;
  readonly loading: ReactNode;
}) {
  const { t } = useTranslation();
  const [ready, setReady] = useState(false);
  return (
    <Document
      file={file}
      options={PDF_OPTIONS}
      loading={loading}
      error={loading}
      onLoadSuccess={(document) => {
        setReady(true);
        onPages(document.numPages);
      }}
      onLoadError={onFailed}
      externalLinkTarget="_blank"
      className="flex justify-center"
    >
      {ready && (
        <div
          aria-label={t('claimFile.documents.viewer.pageLabel', { page })}
          role="group"
          className="overflow-hidden rounded-xs bg-card shadow-[var(--pv-viewer-page-shadow)]"
        >
          <Page
            pageNumber={page}
            {...(fitWidth === null ? { scale } : { width: fitWidth })}
            renderAnnotationLayer={false}
            renderTextLayer
            loading={loading}
            onLoadSuccess={(loaded) => {
              onBaseWidth(loaded.originalWidth);
            }}
          />
        </div>
      )}
    </Document>
  );
}
