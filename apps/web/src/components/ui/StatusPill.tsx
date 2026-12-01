import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, Radio, ShieldAlert } from 'lucide-react';

export type StatusTone = 'neutral' | 'gold' | 'success' | 'warning' | 'danger' | 'mock';

export interface StatusPillProps {
  tone?: StatusTone;
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: 'border-border-subtle bg-surface text-text-secondary',
  gold: 'border-gold/60 bg-surface-raised text-gold',
  success: 'border-success/50 bg-surface text-success',
  warning: 'border-warning/60 bg-surface-raised text-warning',
  danger: 'border-danger-text/60 bg-challenge/40 text-danger-text',
  mock: 'border-gold/70 bg-trim-dark/80 text-gold-highlight',
};

function defaultIcon(tone: StatusTone): ReactNode {
  switch (tone) {
    case 'success':
      return <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'warning':
      return <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'danger':
      return <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'mock':
      return <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    default:
      return <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
}

export function StatusPill({ tone = 'neutral', icon, children, className = '' }: StatusPillProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium leading-tight',
        TONE_CLASSES[tone],
        className,
      ].join(' ')}
    >
      {icon ?? defaultIcon(tone)}
      <span>{children}</span>
    </span>
  );
}
