import { useEffect, useRef } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';
import { audioService } from '../../features/presentation/audioService';

export interface TurnTimerProps {
  remainingMs: number;
  durationMs: number;
  label?: string;
  compact?: boolean;
  isLocalTurn?: boolean;
  turnKey?: string;
  className?: string;
}

const URGENCY_THRESHOLD_MS = 5_000;

/**
 * Displays remaining authoritative turn time using tabular numerals and progress bar.
 * Never mutates game state or resets deadlines.
 * Uses both text/icon and color for the <=5s urgency state, and plays at most one
 * quiet warning cue per eligible local turn.
 */
export function TurnTimer({
  remainingMs,
  durationMs,
  label = 'Turn timer',
  compact = false,
  isLocalTurn = false,
  turnKey = '',
  className = '',
}: TurnTimerProps) {
  const safeDuration = Math.max(1, durationMs);
  const clampedRemaining = Math.max(0, Math.min(remainingMs, safeDuration));
  const seconds = Math.ceil(clampedRemaining / 1000);
  const progressPct = Math.round((clampedRemaining / safeDuration) * 100);
  const isUrgent = clampedRemaining > 0 && clampedRemaining <= URGENCY_THRESHOLD_MS;

  const warnedKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (isLocalTurn && isUrgent && turnKey && warnedKeyRef.current !== turnKey) {
      warnedKeyRef.current = turnKey;
      audioService.play('timer_warning', `timer-warn-${turnKey}`);
    }
  }, [isLocalTurn, isUrgent, turnKey]);

  return (
    <div
      className={[
        'inline-flex flex-col gap-1 rounded-[var(--radius-control)] border px-2.5 py-1.5 backdrop-blur-sm',
        isUrgent
          ? 'border-danger-text/75 bg-[#5E231D]/85 text-warning shadow-[0_0_16px_rgba(163,71,60,0.45)]'
          : 'border-gold/30 bg-[#12201A]/90 text-text-primary shadow-sm',
        className,
      ].join(' ')}
      aria-label={`${label}: ${seconds} seconds remaining${isUrgent ? ', urgent' : ''}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary">
          {isUrgent ? (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-warning" aria-hidden="true" />
          ) : (
            <Clock className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
          )}
          {!compact ? <span>{isUrgent ? 'Hurry' : label}</span> : null}
        </span>
        <span
          className={`font-mono tabular-nums text-sm font-bold ${
            isUrgent ? 'text-warning' : 'text-text-primary'
          }`}
        >
          {seconds}s
        </span>
      </div>
      <div
        className="h-1.5 w-full min-w-[72px] overflow-hidden rounded-full bg-arena-bg/85"
        aria-hidden="true"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-200 ${
            isUrgent
              ? 'bg-gradient-to-r from-[#D96B5C] to-[#F2C38B]'
              : 'bg-gradient-to-r from-[#C29752] to-[#F0D69E]'
          }`}
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
}
