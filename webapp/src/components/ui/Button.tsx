import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export type ButtonVariant = 'primary' | 'secondary';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant;
  /** Shows a busy state and blocks clicks (docs/05 §8: aria-busy). */
  readonly loading?: boolean;
}

/**
 * Prototype `.button` and `.button.secondary` (components.css 8–20).
 * Context-specific sizes from the prototype are passed through `className`.
 */
export const buttonClasses = {
  base: 'inline-flex min-h-[var(--control-height)] cursor-pointer items-center justify-center gap-2 rounded-sm border px-5 text-md leading-none font-semibold whitespace-nowrap transition-[border-color,background,box-shadow,color,transform] duration-[180ms] focus-visible:outline-none disabled:cursor-not-allowed aria-disabled:cursor-not-allowed [&_svg]:size-[17px] [&_svg]:flex-none',
  primary:
    'border-navy-900 bg-linear-145 from-navy-800 to-navy-900 text-action-primary-text shadow-[var(--pv-primary-shadow)] hover:-translate-y-px hover:border-brand-700 hover:from-brand-700 hover:to-navy-800 hover:shadow-[var(--pv-primary-hover-shadow)] focus-visible:shadow-[var(--pv-primary-focus-shadow)] active:translate-y-0 disabled:translate-y-0 disabled:border-line disabled:bg-none disabled:bg-[var(--pv-button-disabled-bg)] disabled:text-[var(--pv-button-disabled-text)] disabled:shadow-none',
  secondary:
    'border-line-strong bg-card text-navy-900 shadow-[var(--shadow-xs),var(--inset-highlight)] hover:border-brand-300 hover:bg-brand-50 hover:shadow-sm focus-visible:shadow-[var(--focus-ring)] disabled:border-line disabled:bg-[var(--pv-button-disabled-bg)] disabled:text-[var(--pv-button-disabled-text)] disabled:shadow-none',
} as const;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    loading = false,
    className,
    type = 'button',
    disabled,
    children,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-busy={loading || undefined}
      // leading-none last: tailwind-merge drops it when a caller changes the font size.
      className={cn(buttonClasses.base, buttonClasses[variant], className, 'leading-none')}
      {...props}
      onClick={loading ? undefined : props.onClick}
    >
      {children}
    </button>
  );
});
