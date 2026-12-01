import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type GameButtonVariant = 'primary' | 'secondary' | 'challenge' | 'ghost' | 'icon';
export type GameButtonSize = 'md' | 'sm';

export interface GameButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: GameButtonVariant;
  size?: GameButtonSize;
  pending?: boolean;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
}

const VARIANT_CLASSES: Record<GameButtonVariant, string> = {
  primary:
    'bg-gold text-on-gold border border-gold-highlight shadow-[var(--shadow-control)] hover:bg-gold-highlight active:scale-[0.97]',
  secondary:
    'bg-surface text-text-primary border border-border-control shadow-[var(--shadow-control)] hover:bg-surface-raised active:scale-[0.97]',
  challenge:
    'bg-challenge text-text-primary border border-danger-text/40 shadow-[var(--shadow-control)] hover:bg-[var(--challenge-hover)] active:scale-[0.97]',
  ghost:
    'bg-transparent text-text-secondary border border-transparent hover:bg-surface/70 hover:text-text-primary active:scale-[0.97]',
  icon: 'bg-surface/90 text-text-primary border border-border-subtle hover:bg-surface-raised hover:border-border-control active:scale-[0.97]',
};

const SIZE_CLASSES: Record<GameButtonSize, string> = {
  md: 'min-h-[44px] min-w-[44px] px-4 py-2 text-[15px] leading-[1.2] font-semibold',
  sm: 'min-h-[44px] min-w-[44px] px-3 py-1.5 text-[13px] leading-[1.2] font-semibold',
};

/**
 * Reusable accessible game button enforcing >=44 CSS px touch targets,
 * semantic token styling, pending state, and visible focus rings.
 */
export const GameButton = forwardRef<HTMLButtonElement, GameButtonProps>(
  (
    {
      variant = 'secondary',
      size = 'md',
      pending = false,
      disabled = false,
      iconLeft,
      iconRight,
      className = '',
      children,
      type = 'button',
      ...rest
    },
    ref,
  ) => {
    const isDisabled = disabled || pending;
    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={pending || undefined}
        className={[
          'inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)]',
          'cursor-pointer select-none transition-[transform,background-color,border-color,opacity]',
          'duration-[var(--duration-press)] ease-[var(--ease-out)]',
          'disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100',
          VARIANT_CLASSES[variant],
          variant === 'icon' ? 'min-h-[44px] min-w-[44px] p-2' : SIZE_CLASSES[size],
          className,
        ].join(' ')}
        {...rest}
      >
        {pending ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : (
          iconLeft
        )}
        {children !== undefined && children !== null ? <span>{children}</span> : null}
        {!pending ? iconRight : null}
      </button>
    );
  },
);

GameButton.displayName = 'GameButton';
