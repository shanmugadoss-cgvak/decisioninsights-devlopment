import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Accessible name — required because the button shows only an icon (docs/05 §8). */
  readonly label: string;
}

/**
 * Icon-only button (ported from ClaimInsights). Visual styles come from the caller; this
 * component guarantees an accessible name, type="button" and a 24×24 px minimum target
 * (WCAG 2.5.8).
 */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, className, type = 'button', children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      className={cn(
        'inline-grid min-h-6 min-w-6 cursor-pointer place-items-center focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
});

/** Prototype `.close-button` (app-new.css 1585–1603). */
export const closeButtonClasses =
  'ml-2 size-9 flex-none rounded-full border-0 bg-transparent text-text hover:bg-surface-hover [&_svg]:size-6';
