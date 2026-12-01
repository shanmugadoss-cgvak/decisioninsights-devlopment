import * as RadixDialog from '@radix-ui/react-dialog';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface SheetProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly className?: string;
  /** Called on Esc before the sheet closes; call event.preventDefault() to keep it open. */
  readonly onEscapeKeyDown?: (event: KeyboardEvent) => void;
  readonly children: ReactNode;
}

/**
 * Drawer that slides in from the right (DI-FR-SH-06; prototype `.claim-details-drawer`,
 * app-new.css 4033–4065). A modal dialog (Radix, APG dialog pattern): focus moves in and is
 * trapped; ✕, Esc or a click outside closes it; the page behind does not scroll; focus
 * returns to what opened it. Label it with SheetTitle.
 */
export function Sheet({ open, onOpenChange, className, onEscapeKeyDown, children }: SheetProps) {
  // Radix returns focus only to a Dialog.Trigger; drawers open from app state (a table row),
  // so remember what had focus and return there on close (WCAG 2.4.3). Same as Dialog.
  const returnFocus = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (open && document.activeElement instanceof HTMLElement)
      returnFocus.current = document.activeElement;
  }, [open]);

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        {/* A plain backdrop: Radix's Overlay injects a style tag the CSP blocks (see Dialog). */}
        <div
          data-dialog-backdrop=""
          className="fixed inset-0 z-[19] animate-backdrop-in bg-[var(--pv-drawer-backdrop)]"
        >
          <RadixDialog.Content
            aria-describedby={undefined}
            {...(onEscapeKeyDown ? { onEscapeKeyDown } : {})}
            className={cn(
              'fixed top-0 right-0 bottom-0 z-20 flex w-[min(390px,92vw)] animate-sheet-in flex-col border-l border-line bg-card shadow-[var(--pv-drawer-shadow)] focus:outline-none',
              className,
            )}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              const target = returnFocus.current;
              if (target?.isConnected) target.focus();
            }}
          >
            {children}
          </RadixDialog.Content>
        </div>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

export const SheetTitle = RadixDialog.Title;
export const SheetClose = RadixDialog.Close;
