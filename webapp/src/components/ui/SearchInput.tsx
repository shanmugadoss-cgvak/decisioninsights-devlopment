import type { LucideIcon } from 'lucide-react';
import { X } from 'lucide-react';
import { useRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export interface SearchInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'value' | 'onChange'
> {
  /** Accessible name (the prototype boxes have no visible label). */
  readonly label: string;
  readonly icon: LucideIcon;
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  /** Accessible name of the ✕ button. */
  readonly clearLabel: string;
}

/**
 * Search box with a leading icon and a ✕ that clears it and puts the focus back
 * (prototype `.search-input`, app-new.css 3468–3598; DI-FR-DB-03). The ✕ shows only when
 * the box has text; the browser's own clear button is hidden.
 */
export function SearchInput({
  label,
  icon: Icon,
  value,
  onValueChange,
  clearLabel,
  className,
  ...props
}: SearchInputProps) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <span className={cn('group relative block min-w-0', className)}>
      <Icon
        aria-hidden="true"
        className="pointer-events-none absolute top-3 left-[11px] z-[3] size-[15px] text-muted group-focus-within:text-brand-600"
      />
      <input
        ref={input}
        type="search"
        aria-label={label}
        value={value}
        onChange={(event) => {
          onValueChange(event.target.value);
        }}
        className="relative z-[1] block h-10 w-full rounded-sm border border-line-strong bg-card py-0 pr-[34px] pl-[35px] text-[10px] text-text shadow-xs outline-none placeholder:text-muted hover:border-brand-300 focus:border-brand-500 focus:shadow-[var(--focus-ring)] [&::-webkit-search-cancel-button]:appearance-none"
        {...props}
      />
      {value !== '' && (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => {
            onValueChange('');
            input.current?.focus();
          }}
          className="absolute top-[7px] right-[5px] z-[4] grid size-[26px] cursor-pointer place-items-center rounded-full border-0 bg-transparent text-muted hover:bg-surface-hover hover:text-navy-900 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-[13px]"
        >
          <X aria-hidden="true" />
        </button>
      )}
    </span>
  );
}
