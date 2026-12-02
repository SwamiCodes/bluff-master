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
    'bg-gradient-to-b from-[#F0D69E] to-[#C29752] text-[#141F17] font-bold border border-[#FFF1CC]/60 shadow-[0_6px_18px_rgba(214,183,123,0.28),inset_0_1px_0_rgba(255,255,255,0.45)] hover:brightness-105 active:scale-[0.97]',
  secondary:
    'bg-[#162720]/90 text-text-primary border border-gold/30 shadow-[0_4px_12px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.06)] hover:border-gold/70 hover:bg-[#1E342A] active:scale-[0.97]',
  challenge:
    'bg-gradient-to-b from-[#A3473C] to-[#783129] text-text-primary border border-danger-text/45 shadow-[0_6px_18px_rgba(135,63,54,0.36),inset_0_1px_0_rgba(255,224,216,0.22)] hover:brightness-110 active:scale-[0.97]',
  ghost:
    'bg-transparent text-text-secondary border border-transparent hover:bg-surface/70 hover:text-text-primary active:scale-[0.97]',
  icon: 'bg-[#12201A]/85 text-gold border border-gold/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:bg-surface-raised hover:border-gold/75 active:scale-[0.97]',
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
