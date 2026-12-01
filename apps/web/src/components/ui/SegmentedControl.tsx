import { useId } from 'react';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  sublabel?: string;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string> {
  label: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  className = '',
}: SegmentedControlProps<T>) {
  const labelId = useId();

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <span id={labelId} className="text-sm font-medium text-text-primary">
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="inline-flex flex-wrap gap-1.5 rounded-[var(--radius-control)] border border-border-subtle bg-surface p-1"
      >
        {options.map((option) => {
          const isSelected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={option.disabled}
              onClick={() => {
                if (!option.disabled) {
                  onChange(option.value);
                }
              }}
              className={[
                'flex min-h-[44px] flex-1 flex-col items-center justify-center rounded-[8px] px-3 py-1.5',
                'cursor-pointer text-center transition-colors duration-[var(--duration-press)]',
                'disabled:cursor-not-allowed disabled:opacity-45',
                isSelected
                  ? 'bg-gold text-on-gold font-semibold shadow-[var(--shadow-control)]'
                  : 'bg-transparent text-text-secondary hover:bg-surface-raised hover:text-text-primary',
              ].join(' ')}
            >
              <span className="text-sm leading-tight">{option.label}</span>
              {option.sublabel ? (
                <span
                  className={`text-[11px] leading-tight ${
                    isSelected ? 'text-on-gold/80' : 'text-text-muted'
                  }`}
                >
                  {option.sublabel}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
