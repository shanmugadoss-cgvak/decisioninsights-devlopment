import { Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { forwardRef, useId, useState } from 'react';
import { TextField, type TextFieldProps } from './TextField';

export interface PasswordFieldProps extends Omit<TextFieldProps, 'type' | 'icon' | 'endAdornment'> {
  readonly showLabel: string;
  readonly hideLabel: string;
}

/**
 * Password field with a show / hide button (prototype `#password` + `.password-toggle`,
 * prototype-new.js 739–750; DI-FR-LG-01). Masked by default; paste and password
 * managers work (WCAG 3.3.8).
 */
export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField({ showLabel, hideLabel, id, ...props }, ref) {
    const [visible, setVisible] = useState(false);
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const ToggleIcon = visible ? EyeOff : Eye;

    return (
      <TextField
        ref={ref}
        id={inputId}
        type={visible ? 'text' : 'password'}
        icon={LockKeyhole}
        {...props}
        endAdornment={
          <button
            type="button"
            aria-label={visible ? hideLabel : showLabel}
            aria-controls={inputId}
            onClick={() => {
              setVisible((value) => !value);
            }}
            className="absolute top-2 right-2 z-[3] grid size-9 cursor-pointer place-items-center rounded-sm text-muted hover:bg-surface-hover hover:text-navy-900 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none"
          >
            <ToggleIcon aria-hidden="true" className="size-[18px]" />
          </button>
        }
      />
    );
  },
);
