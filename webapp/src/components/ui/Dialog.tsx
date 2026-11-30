import * as RadixDialog from '@radix-ui/react-dialog';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

/**
 * How a dialog may be closed:
 * - standard: Esc or a click on the dimmed page
 * - none: only its own buttons (e.g. the idle warning)
 */
export type DialogDismiss = 'standard' | 'none';

export interface DialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly dismiss?: DialogDismiss;
  readonly className?: string;
  readonly children: ReactNode;
  readonly role?: 'dialog' | 'alertdialog';
  /** Element to focus when the dialog opens (default: the first focusable element). */
  readonly onOpenAutoFocus?: (event: Event) => void;
}

/**
 * Accessible modal dialog (APG dialog pattern via Radix): focus moves in and is trapped,
 * returns to where it was on close; labelled by its title (docs/05 §8, CMP-A11Y-20).
 * Visuals follow the prototype `.modal-backdrop` / `.modal` (components.css 76–91).
 */
export function Dialog({
  open,
  onOpenChange,
  dismiss = 'standard',
  className,
  children,
  role = 'dialog',
  onOpenAutoFocus,
}: DialogProps) {
  // Radix returns focus only to a Dialog.Trigger; these dialogs open from app state, so
  // remember what had focus and return there on close (WCAG 2.4.3).
  const returnFocus = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (open && document.activeElement instanceof HTMLElement)
      returnFocus.current = document.activeElement;
  }, [open]);

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        {/*
          A plain backdrop instead of Radix Dialog.Overlay: the Overlay's scroll lock injects a
          <style> element, which the CSP blocks (no style-src 'unsafe-inline'). Page scrolling
          is locked in CSS instead (base.css, [data-dialog-backdrop]).
        */}
        <div
          data-dialog-backdrop=""
          className="fixed inset-0 z-[1000] grid animate-backdrop-in place-items-center overflow-y-auto bg-[var(--pv-backdrop)] p-6"
        >
          <RadixDialog.Content
            role={role}
            className={cn(
              'relative w-[min(480px,calc(100vw-48px))] animate-modal-in rounded-lg border border-brand-200 bg-card p-6 text-left shadow-[var(--shadow-lg),var(--inset-highlight)] focus:outline-none',
              className,
            )}
            onOpenAutoFocus={onOpenAutoFocus}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              const target = returnFocus.current;
              if (target?.isConnected) target.focus();
            }}
            onEscapeKeyDown={(event) => {
              if (dismiss === 'none') event.preventDefault();
            }}
            onPointerDownOutside={(event) => {
              if (dismiss !== 'standard') event.preventDefault();
            }}
            onInteractOutside={(event) => {
              if (dismiss !== 'standard') event.preventDefault();
            }}
          >
            {children}
          </RadixDialog.Content>
        </div>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

export const DialogTitle = RadixDialog.Title;
export const DialogDescription = RadixDialog.Description;
