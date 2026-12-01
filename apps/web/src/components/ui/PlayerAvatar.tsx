import { Cpu, Crown, WifiOff } from 'lucide-react';
import type { SeatConnection } from '@free-arena/contracts';
import { CardCountBadge } from './CardCountBadge';

export interface PlayerAvatarProps {
  name: string;
  cardCount: number;
  isActiveTurn?: boolean;
  isLocal?: boolean;
  isHost?: boolean;
  isProvisionalWinner?: boolean;
  connection?: SeatConnection;
  compact?: boolean;
  className?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return (parts[0] ?? '?').slice(0, 2).toUpperCase();
  return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
}

export function PlayerAvatar({
  name,
  cardCount,
  isActiveTurn = false,
  isLocal = false,
  isHost = false,
  isProvisionalWinner = false,
  connection = 'connected',
  compact = false,
  className = '',
}: PlayerAvatarProps) {
  const isDisconnected = connection === 'reconnecting' || connection === 'disconnected';
  const isRemoved = connection === 'removed';

  const statusDescriptor = isRemoved
    ? 'removed'
    : isDisconnected
      ? 'reconnecting'
      : isProvisionalWinner
        ? 'provisional final claim'
        : isActiveTurn
          ? 'active turn'
          : 'waiting';

  return (
    <div
      aria-label={`${name}, ${cardCount} ${cardCount === 1 ? 'card' : 'cards'}, ${statusDescriptor}`}
      className={[
        'inline-flex items-center gap-2 rounded-[var(--radius-panel)] border px-2.5 py-1.5',
        isActiveTurn
          ? 'border-gold bg-surface-raised shadow-[var(--shadow-selection)]'
          : 'border-border-subtle bg-surface/95',
        isRemoved ? 'opacity-50' : '',
        className,
      ].join(' ')}
    >
      <div
        className={[
          'relative flex shrink-0 items-center justify-center rounded-full font-semibold',
          compact ? 'h-8 w-8 text-xs' : 'h-9 w-9 text-sm',
          isActiveTurn
            ? 'bg-gold text-on-gold ring-2 ring-gold-highlight'
            : 'bg-felt-base text-text-primary border border-border-control/70',
        ].join(' ')}
        aria-hidden="true"
      >
        <span>{getInitials(name)}</span>
        {connection === 'cpu' ? (
          <span className="absolute -right-1 -bottom-1 rounded-full bg-surface-raised p-0.5 text-text-secondary border border-border-subtle">
            <Cpu className="h-2.5 w-2.5" />
          </span>
        ) : isHost ? (
          <span className="absolute -right-1 -bottom-1 rounded-full bg-surface-raised p-0.5 text-gold border border-border-subtle">
            <Crown className="h-2.5 w-2.5" />
          </span>
        ) : null}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span
            title={name}
            className="max-w-[96px] truncate text-[13px] font-medium leading-tight text-text-primary"
          >
            {name}
          </span>
          {isLocal ? (
            <span className="rounded bg-felt-base px-1 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gold">
              You
            </span>
          ) : null}
        </div>

        <div className="mt-0.5 flex items-center gap-1.5">
          <CardCountBadge count={cardCount} compact />
          {isActiveTurn ? (
            <span className="text-[11px] font-semibold text-gold">Turn</span>
          ) : isProvisionalWinner ? (
            <span className="text-[11px] font-semibold text-warning">Final</span>
          ) : isDisconnected ? (
            <span className="inline-flex items-center gap-0.5 text-[11px] text-warning">
              <WifiOff className="h-3 w-3" aria-hidden="true" />
              <span>Reconnecting</span>
            </span>
          ) : isRemoved ? (
            <span className="text-[11px] text-text-muted">Left</span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
