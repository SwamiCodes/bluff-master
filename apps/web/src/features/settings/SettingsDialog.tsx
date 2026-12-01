import { detectPlatformCapabilities } from '../../platform/viewport';
import { useSettingsStore } from '../../stores/settingsStore';
import { GameButton, ModalSheet } from '../../components/ui';

export interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  inMatch?: boolean;
}

/**
 * Screen 16 — Settings Dialog (UI-UX.md §4.16, WIREFRAMES.md §9).
 * Approved defaults: Sound effects ON, Background music OFF.
 * Persists immediately via useSettingsStore; never pauses an active turn timer.
 */
export function SettingsDialog({ open, onClose, inMatch = false }: SettingsDialogProps) {
  const soundEffects = useSettingsStore((s) => s.soundEffects);
  const backgroundMusic = useSettingsStore((s) => s.backgroundMusic);
  const vibration = useSettingsStore((s) => s.vibration);
  const reducedMotion = useSettingsStore((s) => s.reducedMotion);
  const setSoundEffects = useSettingsStore((s) => s.setSoundEffects);
  const setBackgroundMusic = useSettingsStore((s) => s.setBackgroundMusic);
  const setVibration = useSettingsStore((s) => s.setVibration);
  const setReducedMotion = useSettingsStore((s) => s.setReducedMotion);

  const caps = detectPlatformCapabilities();

  return (
    <ModalSheet
      open={open}
      title="Settings"
      description={
        inMatch
          ? 'Changes apply immediately. Turn timer continues while settings are open.'
          : 'Audio, haptic, and motion preferences are saved on this device.'
      }
      onClose={onClose}
      footer={
        <GameButton variant="primary" onClick={onClose}>
          Done
        </GameButton>
      }
    >
      <div className="flex flex-col gap-2.5">
        <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-control)] border border-border-subtle bg-surface px-3 py-2">
          <div>
            <div className="text-sm font-medium text-text-primary">Sound effects</div>
            <div className="text-xs text-text-secondary">Card taps, deals, and challenges</div>
          </div>
          <input
            type="checkbox"
            aria-label="Sound effects"
            checked={soundEffects}
            onChange={(e) => {
              setSoundEffects(e.target.checked);
            }}
            className="h-5 w-5 accent-[var(--gold)]"
          />
        </label>

        <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-control)] border border-border-subtle bg-surface px-3 py-2">
          <div>
            <div className="text-sm font-medium text-text-primary">Background music</div>
            <div className="text-xs text-text-secondary">Optional low-volume table loop</div>
          </div>
          <input
            type="checkbox"
            aria-label="Background music"
            checked={backgroundMusic}
            onChange={(e) => {
              setBackgroundMusic(e.target.checked);
            }}
            className="h-5 w-5 accent-[var(--gold)]"
          />
        </label>

        {caps.vibrationSupported ? (
          <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-control)] border border-border-subtle bg-surface px-3 py-2">
            <div>
              <div className="text-sm font-medium text-text-primary">Vibration</div>
              <div className="text-xs text-text-secondary">Subtle haptic feedback on selection</div>
            </div>
            <input
              type="checkbox"
              aria-label="Vibration"
              checked={vibration}
              onChange={(e) => {
                setVibration(e.target.checked);
              }}
              className="h-5 w-5 accent-[var(--gold)]"
            />
          </label>
        ) : null}

        <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-control)] border border-border-subtle bg-surface px-3 py-2">
          <div>
            <div className="text-sm font-medium text-text-primary">Reduced motion</div>
            <div className="text-xs text-text-secondary">Use short fades instead of card travel</div>
          </div>
          <input
            type="checkbox"
            aria-label="Reduced motion"
            checked={reducedMotion}
            onChange={(e) => {
              setReducedMotion(e.target.checked);
            }}
            className="h-5 w-5 accent-[var(--gold)]"
          />
        </label>
      </div>
    </ModalSheet>
  );
}
