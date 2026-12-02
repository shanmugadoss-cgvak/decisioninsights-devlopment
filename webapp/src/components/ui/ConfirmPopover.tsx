import * as RadixPopover from '@radix-ui/react-popover';
import { useId, type ReactElement, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';

export interface ConfirmPopoverProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** The element the popover points at (not a trigger: the caller decides when to open). */
  readonly children: ReactElement;
  readonly message: string;
  /** A second line under the question (prototype .rq-confirm-note, app-new.css 11017, 11178). */
  readonly note?: string | undefined;
  readonly eyebrow?: string;
  readonly icon: ReactNode;
  readonly confirmLabel?: string;
  /** Red style; focus starts on Cancel (prototype confirmAt()). */
  readonly danger?: boolean;
  readonly onConfirm: () => void;
}

/**
 * Anchored confirmation (DI-FR-SH-05; prototype `confirmAt()` / `.ci-popover`, app-new.css
 * 10693–10745; ported from ClaimInsights). role="alertdialog" labelled by the question;
 * Esc, Cancel or a click outside cancels.
 */
export function ConfirmPopover({
  open,
  onOpenChange,
  children,
  message,
  note,
  eyebrow,
  icon,
  confirmLabel,
  danger = false,
  onConfirm,
}: ConfirmPopoverProps) {
  const { t } = useTranslation();
  const messageId = useId();
  const noteId = useId();

  return (
    <RadixPopover.Root open={open} onOpenChange={onOpenChange}>
      <RadixPopover.Anchor asChild>{children}</RadixPopover.Anchor>
      <RadixPopover.Portal>
        <RadixPopover.Content
          role="alertdialog"
          aria-modal="false"
          aria-labelledby={messageId}
          aria-describedby={note ? noteId : undefined}
          side="top"
          align="end"
          sideOffset={10}
          collisionPadding={8}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            const target = (event.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>(
              danger ? '[data-pop-cancel]' : '[data-pop-ok]',
            );
            target?.focus({ preventScroll: true });
          }}
          className={cn(
            'z-[1300] w-max max-w-[min(380px,calc(100vw-16px))] animate-pop-in rounded-[14px] border bg-card focus:outline-none',
            danger
              ? 'border-cf-red-200 shadow-[var(--pv-pop-danger-shadow)]'
              : 'border-cf-blue-200 shadow-[var(--pv-pop-shadow)]',
          )}
        >
          <div className="flex items-start gap-3 px-4 pt-4 pb-3">
            <span
              aria-hidden="true"
              className={cn(
                'grid size-[38px] flex-none place-items-center rounded-sm [&_svg]:size-[18px]',
                danger
                  ? 'bg-linear-145 from-cf-red-50 to-cf-red-100 text-cf-red-700 shadow-[inset_0_0_0_1px_var(--pv-cf-red-200)]'
                  : 'bg-cf-blue-50 text-cf-blue-700 shadow-[inset_0_0_0_1px_var(--pv-cf-blue-200)]',
              )}
            >
              {icon}
            </span>
            <div className="grid min-w-0 gap-0.5">
              <span
                className={cn(
                  'text-[10px] font-extrabold tracking-[0.08em] uppercase',
                  danger ? 'text-cf-red-600' : 'text-cf-blue-800',
                )}
              >
                {eyebrow ?? t('common.confirm.dangerEyebrow')}
              </span>
              <p
                id={messageId}
                className="m-0 max-w-[280px] text-md leading-[1.35] font-bold text-cf-slate-900"
              >
                {message}
              </p>
              {note && (
                <span
                  id={noteId}
                  className="mt-[3px] block max-w-[280px] text-[12.5px] leading-[1.4] text-cf-slate-500"
                >
                  {note}
                </span>
              )}
            </div>
          </div>
          <div
            className={cn(
              'flex justify-end gap-2 rounded-b-[14px] border-t px-3 py-2.5',
              danger
                ? 'border-cf-red-100 bg-[var(--pv-pop-danger-foot-bg)]'
                : 'border-cf-slate-200 bg-cf-slate-50',
            )}
          >
            <RadixPopover.Close
              data-pop-cancel=""
              className="h-8 cursor-pointer rounded-xs border border-cf-slate-300 bg-card px-4 text-[12.5px] leading-none font-bold text-cf-slate-700 hover:border-cf-slate-400 hover:bg-cf-slate-50 focus-visible:shadow-[var(--pv-pop-focus)] focus-visible:outline-none"
            >
              {t('common.confirm.cancel')}
            </RadixPopover.Close>
            <button
              type="button"
              data-pop-ok=""
              onClick={onConfirm}
              className={cn(
                'h-8 cursor-pointer rounded-xs border px-4 text-[12.5px] leading-none font-bold text-text-inverse focus-visible:shadow-[var(--pv-pop-focus)] focus-visible:outline-none',
                danger
                  ? 'border-cf-red-600 bg-cf-red-600 shadow-[var(--pv-pop-danger-ok-shadow)] hover:border-cf-red-700 hover:bg-cf-red-700'
                  : 'border-[var(--pv-pop-ok)] bg-[var(--pv-pop-ok)] shadow-[var(--pv-pop-ok-shadow)] hover:border-cf-blue-900 hover:bg-cf-blue-900',
              )}
            >
              {confirmLabel ?? t('common.confirm.confirm')}
            </button>
          </div>
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}
