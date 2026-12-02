import * as RadixPopover from '@radix-ui/react-popover';
import { Sparkles } from 'lucide-react';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';

const CLOSE_DELAY_MS = 150;

/**
 * The AI Reasoning popover on a decision row's badge (DI-FR-DC-02; prototype-new.js 3528–3570,
 * app-new.css 11389–11420): an arrow to the badge, a gradient head with the title, then the
 * reasoning. Shown on hover (and while the pointer is on it) and while `forceOpen` (the row has
 * keyboard focus); Esc closes it (WCAG 1.4.13). The same text is in the row's description, so
 * the popover itself is hidden from assistive technology.
 */
export function AiReasoningPopover({
  text,
  forceOpen,
  children,
}: {
  readonly text: string;
  readonly forceOpen: boolean;
  readonly children: ReactElement;
}) {
  const { t } = useTranslation();
  const [hovered, setHovered] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const timer = useRef<number | null>(null);
  const open = (hovered || forceOpen) && !dismissed;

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
  // A new keyboard focus after Esc shows it again.
  const [previousForce, setPreviousForce] = useState(forceOpen);
  if (previousForce !== forceOpen) {
    setPreviousForce(forceOpen);
    if (!forceOpen) setDismissed(false);
  }

  return (
    <RadixPopover.Root open={open}>
      <RadixPopover.Anchor asChild onMouseEnter={show} onMouseLeave={hideSoon}>
        {children}
      </RadixPopover.Anchor>
      <RadixPopover.Portal>
        <RadixPopover.Content
          aria-hidden="true"
          side="bottom"
          align="start"
          alignOffset={-12}
          sideOffset={10}
          collisionPadding={8}
          onMouseEnter={show}
          onMouseLeave={hideSoon}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
          }}
          className="group/pop relative z-[1200] w-[min(440px,calc(100vw-16px))] animate-pop-in rounded-[14px] border border-brand-200 bg-card shadow-[var(--pv-dec-pop-shadow)]"
        >
          {/* The arrow points at the middle of the badge. */}
          <span
            aria-hidden="true"
            className="absolute -top-[7px] left-[calc(12px+var(--radix-popover-trigger-width)/2-7px)] size-3.5 rotate-45 border-t border-l border-brand-200 bg-brand-50 group-data-[side=top]/pop:top-auto group-data-[side=top]/pop:-bottom-[7px] group-data-[side=top]/pop:border-t-0 group-data-[side=top]/pop:border-r group-data-[side=top]/pop:border-b group-data-[side=top]/pop:border-l-0 group-data-[side=top]/pop:bg-card"
          />
          <div className="flex items-center gap-2.5 rounded-t-[14px] border-b border-brand-100 bg-[image:var(--pv-dec-pop-head-bg)] px-3.5 py-3">
            <span className="grid size-8 flex-none place-items-center rounded-[10px] bg-[image:var(--pv-dec-pop-icon-bg)] text-text-inverse shadow-[var(--pv-dec-pop-icon-shadow)] [&_svg]:size-4">
              <Sparkles />
            </span>
            <b className="block text-sm leading-[1.5] font-extrabold text-navy-900">
              {t('claimFile.decision.aiReasoning')}
            </b>
          </div>
          <p className="m-0 px-3.5 pt-3 pb-3.5 text-[13.5px] leading-[1.6] whitespace-pre-wrap text-text">
            {text}
          </p>
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}
