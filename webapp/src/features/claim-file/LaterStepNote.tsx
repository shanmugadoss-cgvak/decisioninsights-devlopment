import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { closeButtonClasses } from '@/components/ui/IconButton';
import { Sheet, SheetClose, SheetTitle } from '@/components/ui/Sheet';
import { cn } from '@/utils/cn';

/**
 * Temporary note for a control whose target is built in a later step (project owner
 * decision, 1 Dec 2026: show the control as in the prototype; it opens this note). Not part
 * of the approved design; each one is removed when its step is built.
 */
export function LaterStepText({ milestone }: { readonly milestone: string }) {
  const { t } = useTranslation();
  return (
    <p className="m-0 text-sm leading-body text-text-soft">
      {t('claimFile.laterStep.body', { milestone })}
    </p>
  );
}

/** The note in a drawer, for controls that will open a drawer (e.g. History → M8). */
export function LaterStepSheet({
  open,
  onOpenChange,
  title,
  milestone,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  readonly milestone: string;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <header className="flex items-start justify-between gap-4 border-b border-line-soft p-6">
        <SheetTitle className="m-0 text-[21px] leading-tight font-bold tracking-[-0.025em] text-text">
          {title}
        </SheetTitle>
        <SheetClose
          aria-label={t('claimFile.laterStep.close')}
          className={cn(
            'grid cursor-pointer place-items-center focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none',
            closeButtonClasses,
          )}
        >
          <X aria-hidden="true" />
        </SheetClose>
      </header>
      <div className="p-6">
        <LaterStepText milestone={milestone} />
      </div>
    </Sheet>
  );
}
