import { Cpu, Crown, WifiOff } from 'lucide-react';
import type { PublicSeatView } from '@free-arena/contracts';
import { CardCountBadge } from '../../components/ui';

export interface PlayerSeatProps {
  seat: PublicSeatView;
  xPct: number;
  yPct: number;
  compact?: boolean;
  highlightRole?: 'challenger' | 'claimant' | null;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return (parts[0] ?? '?').slice(0, 2).toUpperCase();
  return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
}

/**
 * Privacy-safe opponent seat anchored on the measured table perimeter.
 * Never receives or renders opponent private card faces.
 */
export function PlayerSeat({
  seat,
  xPct,
  yPct,
  compact = false,
  highlightRole = null,
}: PlayerSeatProps) {
  const isReconnecting = seat.connection === 'reconnecting' || seat.connection === 'disconnected';
  const isRemoved = seat.connection === 'removed';

  const statusText = isRemoved
    ? 'Left'
    : isReconnecting
      ? 'Reconnecting'
      : seat.isProvisionalWinner
        ? 'Final'
        : seat.isActiveTurn
          ? 'Turn'
          : null;

  return (
    <div
      data-testid={`player-seat-${seat.id}`}
      data-seat-index={seat.seatIndex}
      data-active-turn={seat.isActiveTurn ? 'true' : 'false'}
      aria-label={`${seat.name}, ${seat.cardCount} ${seat.cardCount === 1 ? 'card' : 'cards'}${
        statusText ? `, ${statusText}` : ''
      }`}
      style={{
        left: `${(xPct * 100).toFixed(2)}%`,
        top: `${(yPct * 100).toFixed(2)}%`,
        transform: 'translate(-50%, -50%)',
      }}
      className={[
        'absolute z-20 inline-flex items-center gap-1.5 rounded-[var(--radius-panel)] border backdrop-blur-[2px]',
        'transition-[border-color,box-shadow,background-color] duration-200',
        compact ? 'px-1.5 py-1' : 'px-2.5 py-1.5',
        highlightRole === 'challenger'
          ? 'border-warning bg-[#1E3126]/95 shadow-[0_0_18px_rgba(229,197,139,0.45),0_0_0_2px_var(--warning)]'
          : highlightRole === 'claimant'
            ? 'border-danger-text bg-[#2A1B19]/95 shadow-[0_0_18px_rgba(163,71,60,0.5),0_0_0_2px_var(--challenge)]'
            : seat.isActiveTurn
              ? 'border-[#F2D9A2] bg-gradient-to-b from-[#1E3429]/95 to-[#12221B]/95 shadow-[0_0_20px_rgba(229,197,139,0.4),0_0_0_1.5px_rgba(242,217,162,0.75)]'
              : 'border-gold/25 bg-[#12201A]/90 shadow-[0_6px_16px_rgba(0,0,0,0.4)]',
        isRemoved ? 'opacity-45' : '',
      ].join(' ')}
    >
      {/* Avatar circle */}
      <div
        aria-hidden="true"
        className={[
          'relative flex shrink-0 items-center justify-center rounded-full font-semibold',
          compact ? 'h-6 w-6 text-[10px]' : 'h-8 w-8 text-xs',
          seat.isActiveTurn
            ? 'bg-gold text-on-gold ring-2 ring-gold-highlight'
            : 'border border-border-control/70 bg-felt-base text-text-primary',
        ].join(' ')}
      >
        <span>{getInitials(seat.name)}</span>
        {seat.connection === 'cpu' ? (
          <span className="absolute -right-0.5 -bottom-0.5 rounded-full border border-border-subtle bg-surface-raised p-0.5 text-text-secondary">
            <Cpu className="h-2 w-2" />
          </span>
        ) : seat.isHost ? (
          <span className="absolute -right-0.5 -bottom-0.5 rounded-full border border-border-subtle bg-surface-raised p-0.5 text-gold">
            <Crown className="h-2 w-2" />
          </span>
        ) : null}
      </div>

      {/* Name, count & non-color status */}
      <div className="min-w-0">
        <div className="flex items-center gap-1">
          <span
            title={seat.name}
            className={[
              'truncate font-medium leading-tight text-text-primary',
              compact ? 'max-w-[66px] text-[11px]' : 'max-w-[96px] text-xs',
            ].join(' ')}
          >
            {seat.name}
          </span>
        </div>

        <div className="mt-0.5 flex items-center gap-1">
          <CardCountBadge count={seat.cardCount} compact />
          {seat.isActiveTurn ? (
            <span className="rounded bg-gold px-1 py-0.2 text-[9px] font-bold tracking-wide text-on-gold uppercase">
              Turn
            </span>
          ) : seat.isProvisionalWinner ? (
            <span className="rounded bg-warning/20 px-1 py-0.2 text-[9px] font-semibold text-warning uppercase">
              Final
            </span>
          ) : isReconnecting ? (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-warning">
              <WifiOff className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
              {!compact ? <span>Wait</span> : null}
            </span>
          ) : isRemoved ? (
            <span className="text-[10px] text-text-muted">Left</span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
