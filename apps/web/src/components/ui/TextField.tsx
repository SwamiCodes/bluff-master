import { forwardRef, useId, type InputHTMLAttributes } from 'react';
import { AlertCircle } from 'lucide-react';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string;
  helperText?: string;
  error?: string | null;
  monospace?: boolean;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  (
    { label, helperText, error, monospace = false, id, className = '', disabled, ...rest },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = `${inputId}-error`;
    const helperId = `${inputId}-helper`;

    const describedBy = [error ? errorId : null, helperText && !error ? helperId : null]
      .filter(Boolean)
      .join(' ');

    return (
      <div className="flex flex-col gap-1.5">
        <label htmlFor={inputId} className="text-sm font-medium text-text-primary">
          {label}
        </label>
        <input
          ref={ref}
          id={inputId}
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy || undefined}
          className={[
            'min-h-[44px] w-full rounded-[var(--radius-control)] px-3.5 py-2.5',
            'bg-[#0A1310]/90 text-text-primary placeholder:text-text-muted/75',
            'border transition-all duration-150 focus:outline-none',
            error
              ? 'border-danger-text focus:border-danger-text'
              : 'border-gold/25 hover:border-gold/55 focus:border-gold focus:shadow-[0_0_0_3px_rgba(214,183,123,0.16)]',
            'disabled:cursor-not-allowed disabled:opacity-50',
            monospace ? 'font-mono font-semibold tracking-[0.2em] uppercase tabular-nums' : 'font-sans',
            className,
          ].join(' ')}
          {...rest}
        />
        {error ? (
          <p
            id={errorId}
            role="alert"
            className="flex items-center gap-1.5 text-xs font-medium text-danger-text"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        ) : helperText ? (
          <p id={helperId} className="text-xs text-text-secondary">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  },
);

TextField.displayName = 'TextField';
