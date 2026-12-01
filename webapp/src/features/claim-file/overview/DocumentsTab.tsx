import { FileText, Image, MessagesSquare } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppError } from '@/api';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Skeleton } from '@/components/feedback/Skeleton';
import { buttonClasses } from '@/components/ui/Button';
import type { ClaimDocument } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatDate, formatFileSize } from '@/utils/format';
import { LaterStepSheet } from '../LaterStepNote';

function iconFor(document: ClaimDocument) {
  if (document.kind === 'transcript') return MessagesSquare;
  if (document.mimeType.startsWith('image/')) return Image;
  return FileText;
}

/**
 * Overview › Documents (DI-FR-OV-13; prototype claim-file-process-new.html 201–213,
 * app-new.css 7833–7851, 7900–7903): one card per document. View opens the document viewer
 * at M8; until then a "built in a later step" note (project owner decision).
 */
export function DocumentsTab({
  documents,
  error,
  onRetry,
}: {
  readonly documents: readonly ClaimDocument[] | undefined;
  readonly error: AppError | null;
  readonly onRetry: () => void;
}) {
  const { t } = useTranslation();
  const [viewing, setViewing] = useState(false);

  if (!documents && error) return <ErrorState error={error} onRetry={onRetry} className="py-10" />;
  if (!documents) {
    return (
      <div aria-busy="true" className="grid gap-2.5">
        <span className="sr-only">{t('common.loading')}</span>
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-16 rounded-[10px]" />
        ))}
      </div>
    );
  }
  if (documents.length === 0) {
    return <p className="m-0 py-6 text-sm text-muted">{t('claimFile.documents.empty')}</p>;
  }

  return (
    <>
      <ul aria-label={t('claimFile.documents.label')} className="m-0 grid list-none gap-2.5 p-0">
        {documents.map((document) => {
          const Icon = iconFor(document);
          const image = Icon === Image;
          const size =
            document.kind === 'transcript' || document.sizeBytes === null
              ? t('claimFile.documents.transcript')
              : formatFileSize(document.sizeBytes);
          return (
            <li
              key={document.id}
              className="flex items-center gap-3 rounded-sm border border-line-soft bg-card px-3.5 py-3 hover:border-brand-200 hover:shadow-[var(--pv-cf-doc-card-hover-shadow)]"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-9 flex-none place-items-center rounded-[8px] border shadow-xs [&_svg]:size-5',
                  image
                    ? 'border-brand-200 bg-cf-amber-100 text-cf-amber-800'
                    : 'border-red-line bg-brand-50 text-brand-700',
                )}
              >
                <Icon />
              </span>
              <span className="min-w-0 flex-1">
                <strong className="block truncate text-sm leading-[1.5] font-bold text-text">
                  {document.fileName}
                </strong>
                <small className="mt-0.5 block text-[11px] leading-[1.5] text-muted">
                  {t('claimFile.documents.meta', { date: formatDate(document.receivedAt), size })}
                </small>
              </span>
              <button
                type="button"
                aria-label={t('claimFile.documents.viewLabel', { name: document.fileName })}
                onClick={() => {
                  setViewing(true);
                }}
                className={cn(
                  buttonClasses.base,
                  buttonClasses.secondary,
                  'min-h-[38px] flex-none px-4 text-sm',
                )}
              >
                {t('claimFile.documents.view')}
              </button>
            </li>
          );
        })}
      </ul>
      <LaterStepSheet
        open={viewing}
        onOpenChange={setViewing}
        title={t('claimFile.documents.viewerTitle')}
        milestone="M8"
      />
    </>
  );
}
