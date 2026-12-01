import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { GameButton } from './GameButton';

export interface ModalSheetProps {
  open: boolean;
  title: string;
  description?: string;
  onClose?: () => void;
  closeLabel?: string;
  dismissOnBackdrop?: boolean;
  dismissOnEscape?: boolean;
  footer?: ReactNode;
  children: ReactNode;
  maxWidthClass?: string;
}

/**
 * Accessible modal/sheet bounded to the safe viewport height with local scroll.
 * Handles Escape dismissal and returns focus to the triggering element on close.
 */
export function ModalSheet({
  open,
  title,
  description,
  onClose,
  closeLabel = 'Close dialog',
  dismissOnBackdrop = true,
  dismissOnEscape = true,
  footer,
  children,
  maxWidthClass = 'max-w-md',
}: ModalSheetProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && dismissOnEscape && onClose) {
        event.stopPropagation();
        onClose();
        return;
      }

      // Trap Tab / Shift+Tab focus within the modal dialog
      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) {
          event.preventDefault();
          dialogRef.current.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;

        if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, dismissOnEscape, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3"
      style={{
        paddingTop: 'max(12px, var(--safe-top))',
        paddingRight: 'max(12px, var(--safe-right))',
        paddingBottom: 'max(12px, var(--safe-bottom))',
        paddingLeft: 'max(12px, var(--safe-left))',
      }}
      onClick={(event) => {
        if (dismissOnBackdrop && onClose && event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={[
          'arena-overlay flex max-h-full w-full flex-col rounded-[var(--radius-dialog)]',
          'border border-border-control/70 bg-surface-raised text-text-primary shadow-[var(--shadow-dialog)]',
          'focus:outline-none',
          maxWidthClass,
        ].join(' ')}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border-subtle px-4 py-3">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-semibold leading-snug text-text-primary">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="mt-0.5 text-sm text-text-secondary">
                {description}
              </p>
            ) : null}
          </div>
          {onClose ? (
            <GameButton
              variant="icon"
              onClick={onClose}
              aria-label={closeLabel}
              className="shrink-0"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </GameButton>
          ) : null}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3.5">{children}</div>

        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border-subtle px-4 py-3">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
