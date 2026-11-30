import type { LucideIcon } from 'lucide-react';
import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'size'> {
  readonly label: string;
  /** Icon at the start of the field (prototype `.input-icon`). */
  readonly icon?: LucideIcon;
  /** Error text shown under the field and linked with aria-describedby. */
  readonly error?: string | undefined;
  /** Content placed inside the field at the end (e.g. the show / hide password button). */
  readonly endAdornment?: ReactNode;
  /** Field height: the prototype's 46 px default or the 52 px sign-in size. */
  readonly size?: 'md' | 'lg';
  readonly inputClassName?: string;
  readonly id?: string;
}

/**
 * Labelled text field (prototype `.field`, components.css 36–44; app-new.css 420–475).
 * Visible label, optional leading icon, error message linked to the input and
 * aria-invalid when there is an error (docs/05 §8; WCAG 1.3.1, 3.3.1, 3.3.2).
 */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, icon: Icon, error, endAdornment, size = 'md', className, inputClassName, id, ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const describedBy = [props['aria-describedby'], error ? errorId : undefined]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={cn('mb-5', className)}>
      <label htmlFor={inputId} className="mb-2 block text-md leading-[1.5] font-semibold text-text">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute left-4 z-[2] size-[19px] text-muted',
              size === 'lg' ? 'top-4' : 'top-[13.5px]',
            )}
          />
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          {...props}
          aria-describedby={describedBy || undefined}
          className={cn(
            'block w-full rounded-sm border border-line-strong bg-card px-3.5 text-md text-text shadow-[var(--shadow-xs),var(--inset-highlight)] transition-[border-color,box-shadow] duration-[180ms] outline-none hover:border-[var(--pv-input-hover-border)] focus:border-brand-600 focus:shadow-[var(--focus-ring)]',
            size === 'lg' ? 'h-[52px]' : 'h-[var(--control-height)]',
            Icon && 'pl-[46px]',
            endAdornment !== undefined && 'pr-[50px]',
            error && 'border-red focus:border-red',
            inputClassName,
          )}
        />
        {endAdornment}
      </div>
      {error && (
        <p id={errorId} className="mt-1.5 text-[13px] leading-[1.45] font-semibold text-red-strong">
          {error}
        </p>
      )}
    </div>
  );
});
