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
        className="inline-flex flex-wrap gap-1.5 rounded-[var(--radius-control)] border border-gold/25 bg-[#0A1310]/85 p-1 shadow-inner"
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
                'cursor-pointer text-center transition-all duration-[var(--duration-press)]',
                'disabled:cursor-not-allowed disabled:opacity-45',
                isSelected
                  ? 'bg-gradient-to-b from-[#EED49B] to-[#C49A56] text-[#141F17] font-bold shadow-[0_4px_12px_rgba(214,183,123,0.26),inset_0_1px_0_rgba(255,255,255,0.4)]'
                  : 'bg-transparent text-text-secondary hover:bg-surface-raised/80 hover:text-text-primary',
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
