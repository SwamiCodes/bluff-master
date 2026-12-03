export type TimerUrgency = 'gold' | 'warning' | 'critical' | 'expired';

export function resolveTimerUrgency(seconds: number): TimerUrgency {
  if (seconds <= 0) return 'expired';
  if (seconds <= 5) return 'critical';
  if (seconds <= 15) return 'warning';
  return 'gold';
}
