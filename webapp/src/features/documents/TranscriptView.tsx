import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppError } from '@/api';
import { ErrorState } from '@/components/feedback/ErrorState';
import type { Turn } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatTimestamp } from '@/utils/format';

/**
 * The conversation transcript as formatted text (DI-FR-DV-04): every question and answer with
 * who said it and when, from the same conversation the Overview shows. Plain text only.
 */
export function TranscriptView({
  turns,
  error,
  onRetry,
  claimantName,
  loading,
}: {
  readonly turns: readonly Turn[] | undefined;
  readonly error: AppError | null;
  readonly onRetry: () => void;
  readonly claimantName: string;
  readonly loading: ReactNode;
}) {
  const { t } = useTranslation();
  if (!turns && error) return <ErrorState error={error} onRetry={onRetry} className="py-10" />;
  if (!turns) return loading;
  return (
    <ol
      aria-label={t('claimFile.documents.viewer.transcriptLabel')}
      className="m-0 mx-auto grid w-full max-w-[720px] list-none gap-3 rounded-sm bg-card p-6 shadow-[var(--pv-viewer-page-shadow)]"
    >
      {turns.map((turn) => {
        const assistant = turn.sender === 'assistant';
        return (
          <li key={turn.id} className="grid gap-0.5">
            <span className="flex items-baseline gap-2 text-xs leading-[1.5]">
              <b className={cn('font-bold', assistant ? 'text-brand-700' : 'text-text')}>
                {assistant ? t('claimFile.conversation.assistant') : claimantName}
              </b>
              <time dateTime={turn.at} className="text-cf-slate-500">
                {formatTimestamp(turn.at)}
              </time>
            </span>
            <p className="m-0 text-sm leading-[1.6] whitespace-pre-wrap text-cf-slate-800">
              {turn.text}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
