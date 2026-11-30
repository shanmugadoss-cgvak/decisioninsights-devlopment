import { Clock3 } from 'lucide-react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogDescription, DialogTitle } from '@/components/ui/Dialog';
import { IDLE_SIGN_OUT_AFTER_WARNING_MS, IDLE_WARNING_AFTER_MS } from '@/constants/session';
import { useAuth } from './AuthContext';
import { useIdleTimeout } from './useIdleTimeout';

export function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes)}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Idle warning (DI-FR-LG-05). The visual design is not in the prototype (docs/03 §2.8);
 * it uses the prototype dialog style and is flagged for design review. The countdown is
 * shown visually every second and announced to screen readers every 30 seconds.
 */
export function IdleTimeout({
  warnAfterMs = IDLE_WARNING_AFTER_MS,
  signOutAfterMs = IDLE_SIGN_OUT_AFTER_WARNING_MS,
}: {
  readonly warnAfterMs?: number;
  readonly signOutAfterMs?: number;
}) {
  const { t } = useTranslation();
  const { signOut } = useAuth();
  const stayButton = useRef<HTMLButtonElement>(null);
  const { warning, secondsLeft, stay } = useIdleTimeout({
    warnAfterMs,
    signOutAfterMs,
    onTimeout: () => void signOut('idle'),
  });
  const time = formatCountdown(secondsLeft);
  const announce = secondsLeft % 30 === 0 || secondsLeft <= 10;

  return (
    <Dialog
      open={warning}
      onOpenChange={() => undefined}
      dismiss="none"
      role="alertdialog"
      onOpenAutoFocus={(event) => {
        // Focus the safe choice, "Stay signed in" (APG alert dialog).
        event.preventDefault();
        stayButton.current?.focus();
      }}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="grid size-10 flex-none place-items-center rounded-full bg-brand-50 text-brand-700"
        >
          <Clock3 className="size-5" />
        </span>
        <div className="min-w-0">
          <DialogTitle className="text-lg leading-tight font-bold text-text">
            {t('idle.title')}
          </DialogTitle>
          <DialogDescription className="mt-2 text-md leading-body text-text-soft">
            {t('idle.body', { time })}
          </DialogDescription>
          <p className="sr-only" role="status" aria-live="polite">
            {announce ? t('idle.announce', { time }) : ''}
          </p>
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2.5">
        <Button variant="secondary" onClick={() => void signOut()}>
          {t('idle.signOut')}
        </Button>
        <Button ref={stayButton} onClick={stay}>
          {t('idle.stay')}
        </Button>
      </div>
    </Dialog>
  );
}
