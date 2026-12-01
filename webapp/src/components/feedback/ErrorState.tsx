import { CircleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AppError } from '@/api';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

export interface ErrorStateProps {
  readonly error: AppError;
  readonly onRetry?: () => void;
  readonly className?: string;
}

/**
 * A panel that failed to load: a safe message, the reference for support and Retry
 * (DI-FR-SH-09; FedRAMP SI-11). One failed panel never blocks the page. The visual design
 * is TBD (docs/03 §2.8); built from the prototype tokens, adapted from ClaimInsights.
 */
export function ErrorState({ error, onRetry, className }: ErrorStateProps) {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className={cn(
        'mx-auto grid max-w-[420px] justify-items-center gap-2.5 p-6 text-center',
        className,
      )}
    >
      <CircleAlert aria-hidden="true" className="size-7 text-red-strong" />
      <p className="m-0 text-sm font-semibold text-text">{t(error.messageKey)}</p>
      {error.requestId && (
        <p className="m-0 text-[11px] text-muted select-all">
          {t('errors.reference', { requestId: error.requestId })}
        </p>
      )}
      {onRetry && (
        <Button variant="secondary" className="min-h-[34px] px-4 text-xs" onClick={onRetry}>
          {t('common.retry')}
        </Button>
      )}
    </div>
  );
}
