import { CircleAlert, CircleCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/cn';

/** How long the toast stays (prototype prototype-new.js 4520: 2800 ms). */
export const TOAST_MS = 2800;

export interface ToastMessage {
  readonly text: string;
  readonly tone: 'success' | 'error';
  /** Changes each time the toast should (re)appear. */
  readonly id: number;
}

/**
 * Brief message at the bottom right (prototype `.save-toast`, app-new.css 1533–1557;
 * ported from ClaimInsights). The status region is always on the page, so the message is
 * announced. An in-house component: sonner injects a style tag at runtime, which the CSP
 * blocks (docs/04 §4.4, §10.2). The error tone has no prototype design (Proposed).
 */
export function Toast({ message }: { readonly message: ToastMessage | null }) {
  const [visible, setVisible] = useState<ToastMessage | null>(null);
  const shownId = useRef(0);

  useEffect(() => {
    if (!message || message.id === shownId.current) return undefined;
    shownId.current = message.id;
    setVisible(message);
    const timer = window.setTimeout(() => {
      setVisible(null);
    }, TOAST_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [message]);

  const Icon = visible?.tone === 'error' ? CircleAlert : CircleCheck;
  return (
    <div role="status" aria-live="polite" aria-atomic="true">
      {visible && (
        <div
          className={cn(
            'fixed right-7 bottom-7 z-[60] flex items-center gap-2 rounded-md border px-[18px] py-3.5 text-sm leading-[1.5] font-semibold text-text-inverse shadow-lg',
            visible.tone === 'error'
              ? 'border-[var(--pv-toast-error-border)] bg-red-strong'
              : 'border-[var(--pv-toast-border)] bg-green-strong',
          )}
        >
          <Icon aria-hidden="true" className="size-[18px] flex-none" />
          {visible.text}
        </div>
      )}
    </div>
  );
}
