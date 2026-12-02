import type { LucideIcon } from 'lucide-react';
import {
  ChevronLeft,
  ChevronRight,
  FileQuestion,
  FileText,
  Image as ImageIcon,
  MessagesSquare,
  Minus,
  MoveHorizontal,
  Plus,
  X,
} from 'lucide-react';
import { lazy, Suspense, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Dialog, DialogTitle } from '@/components/ui/Dialog';
import { useConversation } from '@/features/claim-file/hooks/useClaim';
import type { ClaimDocument } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatDate, formatFileSize } from '@/utils/format';
import { ImageView } from './ImageView';
import { TranscriptView } from './TranscriptView';
import { useDocumentContent } from './useDocumentContent';
import { nextZoom, viewerKind, ZOOM_MAX, ZOOM_MIN, type ViewerKind } from './viewerRules';

// pdf.js loads only when a PDF is first opened (DI-FR-DV-02).
const PdfView = lazy(() => import('./PdfView').then((module) => ({ default: module.PdfView })));

const KIND_ICON: Record<ViewerKind, LucideIcon> = {
  pdf: FileText,
  image: ImageIcon,
  transcript: MessagesSquare,
  other: FileQuestion,
};
/**
 * Unavailable page and zoom buttons stay focusable (aria-disabled, not disabled), so focus
 * never drops out of the viewer at the first or last page or zoom limit.
 */
/** Room around the page inside the canvas (p-5 on both sides). */
const CANVAS_PADDING = 40;

const roundButton =
  'grid size-[30px] flex-none cursor-pointer place-items-center rounded-full border border-cf-slate-300 bg-card p-0 text-cf-slate-600 hover:border-cf-slate-400 hover:bg-cf-slate-50 hover:text-cf-slate-900 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none aria-disabled:cursor-not-allowed aria-disabled:border-cf-slate-300 aria-disabled:bg-card aria-disabled:text-cf-slate-600 aria-disabled:opacity-45 [&_svg]:size-4';

/**
 * The document viewer (docs/03 §14.1; DI-FR-DV-01 … 06). A large dialog with the drawer-style
 * header (name, type, size, received date), page and zoom controls, and the document on a
 * light canvas. View only: no download or print (Q16). ← / → change page, + / − zoom; Esc,
 * ✕ or a click outside close it and focus returns to View. The layout is new (no design):
 * proposed from the prototype's drawer and card style and reviewed at M8c.
 */
export function DocumentViewer({
  claimId,
  claimantName,
  document,
  onClose,
}: {
  readonly claimId: string;
  readonly claimantName: string;
  /** The document to show; null when closed. */
  readonly document: ClaimDocument | null;
  readonly onClose: () => void;
}) {
  return (
    <Dialog
      open={document !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      className="flex h-[calc(100vh-48px)] w-[min(960px,calc(100vw-48px))] flex-col overflow-hidden p-0"
    >
      {document && (
        <ViewerBody
          key={document.id}
          claimId={claimId}
          claimantName={claimantName}
          document={document}
          onClose={onClose}
        />
      )}
    </Dialog>
  );
}

function ViewerBody({
  claimId,
  claimantName,
  document,
  onClose,
}: {
  readonly claimId: string;
  readonly claimantName: string;
  readonly document: ClaimDocument;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation();
  const kind = viewerKind(document);
  const usesFile = kind === 'pdf' || kind === 'image';
  const content = useDocumentContent(claimId, document.id, usesFile);
  const conversation = useConversation(claimId, kind === 'transcript');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [scale, setScale] = useState(1);
  const [fit, setFit] = useState(false);
  /** The document's own width at 100 % (PDF page or image), once known. */
  const [baseWidth, setBaseWidth] = useState(0);
  const [canvasWidth, setCanvasWidth] = useState(0);
  const [failed, setFailed] = useState(false);
  const canvas = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = canvas.current;
    if (!element) return undefined;
    const measure = () => {
      setCanvasWidth(element.clientWidth);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);

  const fitWidth = fit ? Math.max(200, canvasWidth - CANVAS_PADDING) : null;
  // The zoom in effect: in Fit to width, the width it fits to over the document's own width.
  const effective = fitWidth !== null && baseWidth > 0 ? fitWidth / baseWidth : scale;
  const typeLabel = t(`claimFile.documents.viewer.type.${kind}`);
  const meta =
    document.sizeBytes === null
      ? t('claimFile.documents.viewer.metaNoSize', {
          type: typeLabel,
          date: formatDate(document.receivedAt),
        })
      : t('claimFile.documents.viewer.meta', {
          type: typeLabel,
          size: formatFileSize(document.sizeBytes),
          date: formatDate(document.receivedAt),
        });
  const Icon = KIND_ICON[kind];
  const showControls = usesFile && !failed && content.data !== undefined;
  const paged = kind === 'pdf' && pages > 0;

  const go = (next: number) => {
    setPage(Math.min(Math.max(next, 1), Math.max(pages, 1)));
  };
  const zoom = (direction: 1 | -1) => {
    if (direction === 1 ? effective >= ZOOM_MAX : effective <= ZOOM_MIN) return;
    setFit(false);
    setScale(nextZoom(effective, direction));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!showControls) return;
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)
      return;
    if (paged && event.key === 'ArrowRight') {
      event.preventDefault();
      go(page + 1);
    } else if (paged && event.key === 'ArrowLeft') {
      event.preventDefault();
      go(page - 1);
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      zoom(1);
    } else if (event.key === '-') {
      event.preventDefault();
      zoom(-1);
    }
  };

  const loading = (
    <p role="status" className="m-0 py-16 text-center text-sm text-cf-slate-500">
      {t('claimFile.documents.viewer.loading')}
    </p>
  );
  const unsupported = (
    <p role="alert" className="m-0 py-16 text-center text-sm font-semibold text-cf-slate-600">
      {t('claimFile.documents.viewer.unsupported')}
    </p>
  );

  return (
    // The keys work anywhere in the viewer; this wrapper only listens (focus stays on controls).
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div onKeyDown={onKeyDown} className="flex min-h-0 flex-1 flex-col">
      <header className="grid grid-cols-[38px_minmax(0,1fr)_auto] items-center gap-3 border-b border-cf-slate-200 bg-[image:var(--pv-an-head-bg)] px-[18px] py-4">
        <span className="grid size-[38px] place-items-center rounded-full bg-card text-cf-blue-700 shadow-[var(--pv-an-head-icon-shadow)] [&_svg]:size-[19px]">
          <Icon aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <DialogTitle className="m-0 truncate text-[17px] leading-[1.2] font-extrabold tracking-[-0.025em] text-cf-slate-900">
            {document.fileName}
          </DialogTitle>
          <p className="m-0 mt-0.5 text-xs leading-[1.55] text-cf-slate-500">{meta}</p>
        </div>
        <button
          type="button"
          aria-label={t('claimFile.documents.viewer.close')}
          onClick={onClose}
          className="grid size-[34px] cursor-pointer place-items-center rounded-[10px] border border-cf-slate-200 bg-card p-0 text-cf-slate-600 hover:bg-cf-slate-100 hover:text-cf-slate-900 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-[17px]"
        >
          <X aria-hidden="true" />
        </button>
      </header>

      {showControls && (
        <div
          role="toolbar"
          aria-label={t('claimFile.documents.viewer.toolbar')}
          className="flex items-center gap-2 border-b border-cf-slate-200 bg-card px-[18px] py-2 text-[13px] text-cf-slate-700"
        >
          {paged && (
            <>
              <button
                type="button"
                aria-label={t('claimFile.documents.viewer.previous')}
                aria-disabled={page <= 1}
                onClick={() => {
                  go(page - 1);
                }}
                className={roundButton}
              >
                <ChevronLeft aria-hidden="true" />
              </button>
              <span aria-live="polite" className="min-w-[88px] text-center font-semibold">
                {t('claimFile.documents.viewer.page', { page, pages })}
              </span>
              <button
                type="button"
                aria-label={t('claimFile.documents.viewer.next')}
                aria-disabled={page >= pages}
                onClick={() => {
                  go(page + 1);
                }}
                className={roundButton}
              >
                <ChevronRight aria-hidden="true" />
              </button>
            </>
          )}
          <span className="flex-1" />
          <button
            type="button"
            aria-label={t('claimFile.documents.viewer.zoomOut')}
            aria-disabled={effective <= ZOOM_MIN}
            onClick={() => {
              zoom(-1);
            }}
            className={roundButton}
          >
            <Minus aria-hidden="true" />
          </button>
          <output aria-live="polite" className="min-w-[46px] text-center font-semibold">
            {t('claimFile.documents.viewer.zoom', { percent: Math.round(effective * 100) })}
          </output>
          <button
            type="button"
            aria-label={t('claimFile.documents.viewer.zoomIn')}
            aria-disabled={effective >= ZOOM_MAX}
            onClick={() => {
              zoom(1);
            }}
            className={roundButton}
          >
            <Plus aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-pressed={fit}
            onClick={() => {
              setFit((value) => !value);
            }}
            className={cn(
              'inline-flex h-[30px] cursor-pointer items-center gap-1.5 rounded-pill border px-3 text-xs font-semibold focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-4',
              fit
                ? 'border-cf-blue-600 bg-cf-blue-50 text-cf-blue-800'
                : 'border-cf-slate-300 bg-card text-cf-slate-600 hover:border-cf-slate-400 hover:bg-cf-slate-50',
            )}
          >
            <MoveHorizontal aria-hidden="true" />
            {t('claimFile.documents.viewer.fit')}
          </button>
        </div>
      )}

      <div
        ref={canvas}
        // A scrollable region the keyboard must reach (axe scrollable-region-focusable).
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="min-h-0 flex-1 overflow-auto bg-cf-slate-100 p-5 focus-visible:shadow-[inset_var(--focus-ring)] focus-visible:outline-none"
      >
        {kind === 'transcript' ? (
          <TranscriptView
            turns={conversation.data}
            error={conversation.error}
            onRetry={() => void conversation.refetch()}
            claimantName={claimantName}
            loading={loading}
          />
        ) : kind === 'other' || failed ? (
          unsupported
        ) : content.error && !content.data ? (
          <ErrorState
            error={content.error}
            onRetry={() => void content.refetch()}
            className="py-10"
          />
        ) : !content.data ? (
          loading
        ) : kind === 'pdf' ? (
          <Suspense fallback={loading}>
            <PdfView
              file={content.data}
              page={page}
              scale={scale}
              fitWidth={fitWidth}
              onPages={(count) => {
                setPages(count);
              }}
              onBaseWidth={setBaseWidth}
              onFailed={() => {
                setFailed(true);
              }}
              loading={loading}
            />
          </Suspense>
        ) : (
          <ImageView
            file={content.data}
            alt={t('claimFile.documents.viewer.imageAlt', {
              name: document.fileName,
              type: typeLabel,
            })}
            scale={scale}
            fitWidth={fitWidth}
            onBaseWidth={setBaseWidth}
          />
        )}
      </div>
    </div>
  );
}
