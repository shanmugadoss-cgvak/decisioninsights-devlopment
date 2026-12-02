import * as RadixPopover from '@radix-ui/react-popover';
import { useEffect, useRef, useState, type ReactElement, type Ref } from 'react';

/** How long the tip stays after the pointer leaves, so it can move onto the tip. */
const CLOSE_DELAY_MS = 150;

/**
 * A short visual tooltip anchored to its child: shown on hover (and while the pointer is on
 * the tip itself) or while `forceOpen` (e.g. the row has keyboard focus); Esc closes it
 * (WCAG 1.4.13). The same text must be available to screen readers in the page itself
 * (e.g. aria-describedby), so the tip is hidden from assistive technology.
 * `ref` reaches the child, so an outer anchor (e.g. a ConfirmPopover around the tip) is
 * placed against the child too.
 */
export function HoverTip({
  text,
  forceOpen = false,
  openOnFocus = false,
  disabled = false,
  children,
  ref,
}: {
  readonly text: string;
  readonly forceOpen?: boolean;
  /** Also show while the anchor itself has focus (a focusable anchor, e.g. an info button). */
  readonly openOnFocus?: boolean;
  /** Never shows (the anchor stays the same element, so focus is kept when the tip comes and goes). */
  readonly disabled?: boolean;
  readonly children: ReactElement;
  readonly ref?: Ref<HTMLDivElement>;
}) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const timer = useRef<number | null>(null);
  const open = !disabled && (hovered || forceOpen || focused) && !dismissed;

  const cancel = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  };
  const show = () => {
    cancel();
    setDismissed(false);
    setHovered(true);
  };
  const hideSoon = () => {
    cancel();
    timer.current = window.setTimeout(() => {
      setHovered(false);
    }, CLOSE_DELAY_MS);
  };

  useEffect(() => cancel, []);
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDismissed(true);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);
  // A new focus after Esc shows the tip again (adjusting state while rendering).
  const [previousForce, setPreviousForce] = useState(forceOpen);
  if (previousForce !== forceOpen) {
    setPreviousForce(forceOpen);
    if (!forceOpen) setDismissed(false);
  }

  return (
    <RadixPopover.Root open={open}>
      <RadixPopover.Anchor
        asChild
        ref={ref}
        onMouseEnter={show}
        onMouseLeave={hideSoon}
        {...(openOnFocus
          ? {
              onFocus: () => {
                setDismissed(false);
                setFocused(true);
              },
              onBlur: () => {
                setFocused(false);
              },
            }
          : {})}
      >
        {children}
      </RadixPopover.Anchor>
      <RadixPopover.Portal>
        <RadixPopover.Content
          aria-hidden="true"
          side="top"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          onMouseEnter={show}
          onMouseLeave={hideSoon}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
          }}
          className="z-[1200] max-w-[min(420px,calc(100vw-16px))] animate-pop-in rounded-sm bg-navy-900 px-3 py-2 text-xs leading-[1.45] font-medium text-text-inverse shadow-lg"
        >
          {text}
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}
