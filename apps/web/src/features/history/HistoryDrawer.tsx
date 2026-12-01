import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { PublicHistoryEntry } from '@free-arena/contracts';
import { GameButton } from '../../components/ui';

export interface HistoryDrawerProps {
  open: boolean;
  entries: readonly PublicHistoryEntry[];
  onClose: () => void;
}

/**
 * Screen 14 — Compact Landscape-Adapted Game History Side Drawer (UI-UX.md §4.14, WIREFRAMES.md §8).
 * Displays ONLY public events (claims, passes, challenges, reveals, outcomes, auto-actions).
 * Never exposes private opponent card faces; does not pause turn timer.
 * Traps keyboard focus and restores focus to trigger on close.
 */
export function HistoryDrawer({ open, entries, onClose }: HistoryDrawerProps) {
  const drawerRef = useRef<HTMLElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    drawerRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key === 'Tab' && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) {
          e.preventDefault();
          drawerRef.current.focus();
          return;
        }
        if (e.shiftKey && (document.activeElement === first || document.activeElement === drawerRef.current)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Game History"
        tabIndex={-1}
        data-testid="history-drawer"
        className="flex h-full w-full max-w-[300px] flex-col border-l border-border-control/70 bg-surface-raised/98 shadow-[var(--shadow-dialog)] focus:outline-none"
        style={{
          paddingTop: 'max(8px, var(--safe-top))',
          paddingRight: 'max(8px, var(--safe-right))',
          paddingBottom: 'max(8px, var(--safe-bottom))',
        }}
      >
        <div className="flex items-center justify-between gap-2 border-b border-border-subtle px-3.5 py-2.5">
          <div>
            <h2 className="text-base font-semibold text-text-primary">Game History</h2>
            <p className="text-[11px] text-text-secondary">Public match events only</p>
          </div>
          <GameButton
            variant="icon"
            aria-label="Close history"
            onClick={onClose}
            className="!min-h-[36px] !min-w-[36px] !p-1.5"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </GameButton>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2.5">
          {entries.length === 0 ? (
            <p className="py-6 text-center text-xs text-text-muted">No moves played yet.</p>
          ) : (
            <ol className="flex flex-col gap-1.5">
              {entries.map((entry) => (
                <li
                  key={entry.id}
                  className="rounded-[var(--radius-control)] border border-border-subtle bg-surface px-2.5 py-2 text-xs text-text-primary"
                >
                  <span className="font-medium">{entry.summary}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </aside>
    </div>
  );
}
