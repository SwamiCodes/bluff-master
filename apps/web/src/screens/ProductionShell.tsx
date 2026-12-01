import { PortraitShell } from '../components/layout/ResponsiveShell';
import { StatusPill } from '../components/ui';

/**
 * Lightweight production shell during UI-first M0–M1 phase.
 * Dev-only workbenches (M0 Foundation, M1 Card Design, mock fixtures, and unused
 * typography studies) are excluded from production bundles via import.meta.env.DEV.
 */
export function ProductionShell() {
  return (
    <PortraitShell maxWidthClass="max-w-lg">
      <div className="mt-16 flex flex-col items-center gap-4 rounded-[var(--radius-dialog)] border border-border-subtle bg-surface/80 p-6 text-center shadow-[var(--shadow-dialog)]">
        <StatusPill tone="gold">Free Arena · Bluff</StatusPill>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary">Free Arena</h1>
        <p className="text-sm text-text-secondary">
          UI foundation is active. Gameplay screens will be enabled in Milestone M3 after card
          artwork (M1) and arena layout (M2) visual approval.
        </p>
      </div>
    </PortraitShell>
  );
}
