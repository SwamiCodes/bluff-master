import { Cpu, Crown, WifiOff } from 'lucide-react';
import type { PublicSeatView, TurnDeadline } from '@free-arena/contracts';
import { CircularTurnTimer, resolveTimerUrgency } from '../../components/ui';
import type { SeatZone } from './layoutSolver';

export interface PlayerSeatProps {
  seat: PublicSeatView;
  xPct: number;
  yPct: number;
  zone?: SeatZone;
  compact?: boolean;
  highlightRole?: 'challenger' | 'claimant' | null;
  turnDeadline?: TurnDeadline | null;
  turnKey?: string;
  reducedMotion?: boolean;
  /** Brief visual confirmation when this seat just passed so all players immediately see it */
  justPassed?: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return (parts[0] ?? '?').slice(0, 2).toUpperCase();
  return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
}

const URGENCY_TEXT_CLASS = {
  gold: 'text-[#D6B77B]',
  warning: 'text-[#E5A84B]',
  critical: 'text-[#E56754]',
  expired: 'text-text-muted',
} as const;

/**
 * Privacy-safe opponent seat anchored on the measured table perimeter (tableUI.md §7 & §8).
 * - Active seat integrates the circular authoritative turn timer ring, readable seconds,
 *   and THINKING... (CPU) or PLAYING... (human) indicator.
 * - Inactive seat uses neutral #0B2117 surface with #365440 border and no timer/Waiting clutter.
 * - Never receives or renders opponent private card faces.
 */
export function PlayerSeat({
  seat,
  xPct,
  yPct,
  zone,
  compact = false,
  highlightRole = null,
  turnDeadline = null,
  turnKey = '',
  reducedMotion = false,
  justPassed = false,
}: PlayerSeatProps) {
  const isReconnecting = seat.connection === 'reconnecting' || seat.connection === 'disconnected';
  const isRemoved = seat.connection === 'removed';
  const hasActiveDeadline =
    seat.isActiveTurn &&
    turnDeadline !== null &&
    turnDeadline.actorId === seat.id &&
    !isRemoved;

  const remainingSeconds = hasActiveDeadline
    ? Math.ceil(Math.max(0, Math.min(turnDeadline.remainingMs, turnDeadline.durationMs)) / 1000)
    : 0;
  const urgency = resolveTimerUrgency(remainingSeconds);
  const activeVerb = seat.connection === 'cpu' ? 'THINKING...' : 'PLAYING...';

  const statusText = isRemoved
    ? 'Left'
    : isReconnecting
      ? 'Reconnecting'
      : seat.isProvisionalWinner
        ? 'Final'
        : seat.isActiveTurn
          ? activeVerb
          : justPassed
            ? 'Passed'
            : null;

  const cardLabel = compact
    ? `${seat.cardCount}`
    : `${seat.cardCount} ${seat.cardCount === 1 ? 'card' : 'cards'}`;

  const avatarSize = compact ? 30 : 38;

  const avatarBadge =
    seat.connection === 'cpu' ? (
      <span
        aria-hidden="true"
        className="absolute -right-0.5 -bottom-0.5 z-20 rounded-full border border-[#365440] bg-[#0B2117] p-0.5 text-[#A9BCB0]"
      >
        <Cpu className="h-2 w-2" />
      </span>
    ) : seat.isHost ? (
      <span
        aria-hidden="true"
        className="absolute -right-0.5 -bottom-0.5 z-20 rounded-full border border-[#D6B77B]/60 bg-[#0B2117] p-0.5 text-[#D6B77B]"
      >
        <Crown className="h-2 w-2" />
      </span>
    ) : null;

  // Safe edge-clamped positioning so seats NEVER clip off viewport edges or overlap the top bar
  const positionStyle =
    zone === 'left'
      ? {
          left: 'clamp(6px, 2.2%, 28px)',
          top: `${(yPct * 100).toFixed(2)}%`,
          transform: 'translateY(-50%)',
        }
      : zone === 'right'
        ? {
            right: 'clamp(6px, 2.2%, 28px)',
            top: `${(yPct * 100).toFixed(2)}%`,
            transform: 'translateY(-50%)',
          }
        : zone === 'top'
          ? {
              left: `${(xPct * 100).toFixed(2)}%`,
              top: '4px',
              transform: 'translateX(-50%)',
            }
          : zone === 'upper-left'
            ? {
                left: `max(6px, calc(${(xPct * 100).toFixed(2)}% - ${compact ? 42 : 58}px))`,
                top: `max(4px, calc(${(yPct * 100).toFixed(2)}% - ${compact ? 16 : 20}px))`,
              }
            : zone === 'upper-right'
              ? {
                  right: `max(6px, calc(${((1 - xPct) * 100).toFixed(2)}% - ${compact ? 42 : 58}px))`,
                  top: `max(4px, calc(${(yPct * 100).toFixed(2)}% - ${compact ? 16 : 20}px))`,
                }
              : {
                  left: `${(xPct * 100).toFixed(2)}%`,
                  top: `${(yPct * 100).toFixed(2)}%`,
                  transform: 'translate(-50%, -50%)',
                };

  return (
    <div
      data-testid={`player-seat-${seat.id}`}
      data-seat-index={seat.seatIndex}
      data-active-turn={seat.isActiveTurn ? 'true' : 'false'}
      data-just-passed={justPassed ? 'true' : 'false'}
      aria-label={`${seat.name}, ${seat.cardCount} ${seat.cardCount === 1 ? 'card' : 'cards'}${
        statusText ? `, ${statusText}` : ''
      }${hasActiveDeadline ? `, ${remainingSeconds}s remaining` : ''}`}
      style={positionStyle}
      className={[
        'absolute z-20 inline-flex items-center rounded-[var(--radius-panel)] border backdrop-blur-[2px]',
        'transition-[border-color,box-shadow,background-color] duration-200',
        compact ? 'gap-1.5 px-2 py-1' : 'gap-2.5 px-3 py-1.5',
        highlightRole === 'challenger'
          ? 'border-[#E5A84B] bg-[#162B20]/96 shadow-[0_0_16px_rgba(229,168,75,0.4),0_0_0_1.5px_#E5A84B]'
          : highlightRole === 'claimant'
            ? 'border-[#F08373] bg-[#281A18]/96 shadow-[0_0_16px_rgba(240,131,115,0.42),0_0_0_1.5px_#F08373]'
            : justPassed
              ? 'border-[#E5A84B]/80 bg-[#13291F]/95 shadow-[0_0_14px_rgba(229,168,75,0.28)]'
              : seat.isActiveTurn
                ? urgency === 'critical'
                  ? 'border-[#E56754]/90 bg-[#0B2117]/95 shadow-[0_0_18px_rgba(229,103,84,0.34),0_6px_16px_rgba(0,0,0,0.45)]'
                  : 'border-[#D6B77B]/85 bg-[#0B2117]/95 shadow-[0_0_18px_rgba(214,183,123,0.28),0_6px_16px_rgba(0,0,0,0.45)]'
                : 'border-[#365440] bg-[#0B2117]/90 shadow-[0_4px_12px_rgba(0,0,0,0.38)]',
        isRemoved ? 'opacity-45' : '',
      ].join(' ')}
    >
      {/* Left: Initials Avatar (wrapped with Circular Authoritative Turn Timer when active) */}
      <div className="flex shrink-0 flex-col items-center">
        <div className="relative">
          {hasActiveDeadline ? (
            <CircularTurnTimer
              remainingMs={turnDeadline.remainingMs}
              durationMs={turnDeadline.durationMs}
              size={avatarSize}
              strokeWidth={compact ? 2.6 : 3.2}
              label={`${seat.name}'s turn`}
              isLocalTurn={false}
              turnKey={turnKey}
              reducedMotion={reducedMotion}
            >
              <span
                aria-hidden="true"
                className={`flex items-center justify-center rounded-full bg-[#173326] font-semibold text-[#FFF8E7] ${
                  compact ? 'h-5 w-5 text-[9px]' : 'h-7 w-7 text-[11px]'
                }`}
              >
                {getInitials(seat.name)}
              </span>
            </CircularTurnTimer>
          ) : (
            <div
              aria-hidden="true"
              style={{ width: `${avatarSize - 4}px`, height: `${avatarSize - 4}px` }}
              className={[
                'flex items-center justify-center rounded-full font-semibold',
                compact ? 'text-[10px]' : 'text-xs',
                seat.isActiveTurn
                  ? 'border border-[#D6B77B] bg-[#1D3B2C] text-[#FFF8E7]'
                  : 'border border-[#365440] bg-[#142F22] text-[#FFF8E7]',
              ].join(' ')}
            >
              {getInitials(seat.name)}
            </div>
          )}
          {avatarBadge}
        </div>

        {/* Readable seconds beneath active opponent avatar on desktop */}
        {hasActiveDeadline && !compact ? (
          <span
            data-testid={`seat-timer-seconds-${seat.id}`}
            style={{ fontFamily: 'var(--font-hud)' }}
            className={`mt-0.5 text-[11px] font-bold leading-none tabular-nums ${URGENCY_TEXT_CLASS[urgency]}`}
          >
            {remainingSeconds}s
          </span>
        ) : null}
      </div>

      {/* Right: Name, Card Count & Active/Pass Status */}
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span
            title={seat.name}
            style={{ fontFamily: 'var(--font-ui)' }}
            className={[
              'truncate font-semibold leading-tight text-[#FFF8E7]',
              compact ? 'max-w-[68px] text-[11px]' : 'max-w-[112px] text-xs',
            ].join(' ')}
          >
            {seat.name}
          </span>
          {hasActiveDeadline && compact ? (
            <span
              data-testid={`seat-timer-seconds-${seat.id}`}
              style={{ fontFamily: 'var(--font-hud)' }}
              className={`shrink-0 text-[11px] font-bold leading-none tabular-nums ${URGENCY_TEXT_CLASS[urgency]}`}
            >
              {remainingSeconds}s
            </span>
          ) : null}
        </div>

        <div className="mt-0.5 flex items-center gap-1.5">
          <span
            style={{ fontFamily: 'var(--font-ui)' }}
            className={`whitespace-nowrap tabular-nums font-semibold leading-tight text-[#A9BCB0] ${
              compact ? 'text-[10px]' : 'text-[11px]'
            }`}
          >
            {cardLabel}
          </span>

          {justPassed && !seat.isActiveTurn ? (
            <span
              data-testid={`seat-passed-badge-${seat.id}`}
              style={{ fontFamily: 'var(--font-hud)' }}
              className="rounded border border-[#E5A84B]/70 bg-[#E5A84B]/18 px-1.5 py-0.2 text-[10px] font-bold tracking-wider text-[#F2D399] uppercase"
            >
              PASSED
            </span>
          ) : seat.isProvisionalWinner ? (
            <span className="rounded bg-[#E5A84B]/20 px-1 py-0.2 text-[9px] font-bold tracking-wide text-[#E5A84B] uppercase">
              FINAL
            </span>
          ) : isReconnecting ? (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#E5A84B]">
              <WifiOff className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
              {!compact ? <span>Wait</span> : null}
            </span>
          ) : isRemoved ? (
            <span className="text-[10px] text-text-muted">Left</span>
          ) : null}
        </div>

        {/* Active opponent verb: THINKING... (CPU) or PLAYING... (Human) */}
        {seat.isActiveTurn && !isRemoved && !isReconnecting ? (
          <div
            data-testid={`seat-active-status-${seat.id}`}
            style={{ fontFamily: 'var(--font-hud)' }}
            className={`mt-0.5 text-[10px] font-bold leading-none tracking-[0.1em] uppercase ${
              hasActiveDeadline ? URGENCY_TEXT_CLASS[urgency] : 'text-[#D6B77B]'
            }`}
          >
            {activeVerb}
          </div>
        ) : null}
      </div>
    </div>
  );
}
