import { memo, useEffect, useRef, type ReactNode } from 'react';
import { audioService } from '../../features/presentation/audioService';
import { resolveTimerUrgency, type TimerUrgency } from './timerUtils';

export interface CircularTurnTimerProps {
  remainingMs: number;
  durationMs: number;
  /** Outer diameter in CSS pixels */
  size?: number;
  strokeWidth?: number;
  label?: string;
  isLocalTurn?: boolean;
  turnKey?: string;
  reducedMotion?: boolean;
  /** Optional center content (e.g. player initials avatar). If omitted, renders bold seconds inside. */
  children?: ReactNode;
  className?: string;
}

const STROKE_COLORS: Record<TimerUrgency, string> = {
  gold: 'var(--timer-gold, #D6B77B)',
  warning: 'var(--timer-warning, #E5A84B)',
  critical: 'var(--timer-critical, #E56754)',
  expired: 'rgba(169, 188, 176, 0.3)',
};

const TEXT_CLASSES: Record<TimerUrgency, string> = {
  gold: 'text-[#FFF8E7]',
  warning: 'text-[#E5A84B]',
  critical: 'text-[#E56754]',
  expired: 'text-text-muted',
};

/**
 * Authoritative circular SVG turn countdown (tableUI.md §8).
 * - Derives seconds and arc strictly from authoritative `remainingMs / durationMs`.
 * - Thresholds: 30–16s Gold (#D6B77B), 15–6s Amber (#E5A84B), 5–1s Critical Red (#E56754) + restrained pulse.
 * - Never invents a fresh client timer or mutates state; plays at most one subtle warning cue per local turn <=5s.
 */
export const CircularTurnTimer = memo(function CircularTurnTimer({
  remainingMs,
  durationMs,
  size = 44,
  strokeWidth = 3.5,
  label = 'Turn timer',
  isLocalTurn = false,
  turnKey = '',
  reducedMotion = false,
  children,
  className = '',
}: CircularTurnTimerProps) {
  const safeDuration = Math.max(1, durationMs);
  const clampedRemaining = Math.max(0, Math.min(remainingMs, safeDuration));
  const seconds = Math.ceil(clampedRemaining / 1000);
  const progress = Math.max(0, Math.min(1, clampedRemaining / safeDuration));
  const urgency = resolveTimerUrgency(seconds);

  const warnedKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (isLocalTurn && urgency === 'critical' && turnKey && warnedKeyRef.current !== turnKey) {
      warnedKeyRef.current = turnKey;
      audioService.play('timer_warning', `timer-warn-${turnKey}`);
    }
  }, [isLocalTurn, urgency, turnKey]);

  const center = size / 2;
  const radius = Math.max(2, center - strokeWidth / 2 - 1);
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const digitSizeClass =
    size <= 32 ? 'text-[11px]' : size <= 38 ? 'text-xs' : size <= 46 ? 'text-sm' : 'text-base';

  return (
    <div
      data-testid="circular-turn-timer"
      data-timer-urgency={urgency}
      data-timer-seconds={seconds}
      role="timer"
      aria-label={`${label}: ${seconds} ${seconds === 1 ? 'second' : 'seconds'} remaining${
        urgency === 'critical' ? ', urgent' : ''
      }`}
      style={{ width: `${size}px`, height: `${size}px` }}
      className={[
        'relative inline-flex shrink-0 items-center justify-center rounded-full',
        urgency === 'critical' && !reducedMotion ? 'animate-timer-critical' : '',
        className,
      ].join(' ')}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -rotate-90"
      >
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="rgba(11, 33, 23, 0.85)"
          stroke="rgba(54, 84, 64, 0.72)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={STROKE_COLORS[urgency]}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: reducedMotion ? 'none' : 'stroke-dashoffset 220ms linear, stroke 200ms ease',
          }}
        />
      </svg>

      <div className="relative z-10 flex items-center justify-center">
        {children ?? (
          <span
            style={{ fontFamily: 'var(--font-hud)' }}
            className={`font-bold leading-none tabular-nums tracking-tight ${digitSizeClass} ${TEXT_CLASSES[urgency]}`}
          >
            {seconds}s
          </span>
        )}
      </div>
    </div>
  );
});
