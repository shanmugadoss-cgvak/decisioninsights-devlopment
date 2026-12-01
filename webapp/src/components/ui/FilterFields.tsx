import type { SelectHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

/**
 * Compact filter fields of the Dashboard filters panel (prototype `.advanced-filter-panel`,
 * app-new.css 3610–3739; DI-FR-DB-04). Native controls, as the PRD asks.
 */
const control =
  'block h-10 w-full min-w-0 rounded-sm border border-line-strong bg-card text-[10px] font-normal text-text shadow-xs outline-none hover:border-brand-300 focus:border-brand-500 focus:shadow-[var(--focus-ring)]';

export interface SelectFieldProps extends Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'onChange'
> {
  readonly label: string;
  readonly options: readonly { readonly value: string; readonly label: string }[];
  readonly onValueChange: (value: string) => void;
}

/** Native select whose accessible name is its (visually hidden) label. */
export function SelectField({
  label,
  options,
  onValueChange,
  className,
  ...props
}: SelectFieldProps) {
  return (
    <select
      aria-label={label}
      onChange={(event) => {
        onValueChange(event.target.value);
      }}
      className={cn(control, 'cursor-pointer pr-[30px] pl-2.5', className)}
      {...props}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

export interface DateFieldProps {
  readonly label: string;
  readonly value: string;
  readonly onValueChange: (value: string) => void;
}

/**
 * Native date input with the prototype's placeholder text (`.date-filter-input`): the
 * label shows inside the empty field and the browser's mm/dd/yyyy mask is hidden until
 * the field has focus or a value. The label is also the accessible name.
 */
export function DateField({ label, value, onValueChange }: DateFieldProps) {
  return (
    <span className="group relative block min-w-0">
      {value === '' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 z-[2] max-w-[calc(100%-42px)] -translate-y-1/2 truncate text-[10px] leading-none text-muted group-focus-within:hidden"
        >
          {label}
        </span>
      )}
      <input
        type="date"
        aria-label={label}
        value={value}
        onChange={(event) => {
          onValueChange(event.target.value);
        }}
        className={cn(
          control,
          'pr-[7px] pl-2.5 [&::-webkit-calendar-picker-indicator]:opacity-[0.72]',
          value === '' &&
            '[&::-webkit-datetime-edit]:text-transparent focus:[&::-webkit-datetime-edit]:text-text',
        )}
      />
    </span>
  );
}
