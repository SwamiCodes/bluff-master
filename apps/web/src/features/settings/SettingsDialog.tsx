import type { ReactNode } from 'react';
import { Music, Smartphone, Sparkles, Volume2 } from 'lucide-react';
import { detectPlatformCapabilities } from '../../platform/viewport';
import { useSettingsStore } from '../../stores/settingsStore';
import { GameButton, ModalSheet } from '../../components/ui';

export interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  inMatch?: boolean;
}

function SettingSwitchRow({
  icon,
  title,
  subtitle,
  checked,
  onChange,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex min-h-[54px] cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-control)] border border-gold/25 bg-[#0D1915]/85 px-3.5 py-2.5 transition-colors hover:border-gold/55">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/25 bg-[#15261F] text-gold">
          {icon}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-text-primary">{title}</div>
          <div className="text-xs text-text-secondary">{subtitle}</div>
        </div>
      </div>

      <span className="relative inline-flex shrink-0 items-center">
        <input
          type="checkbox"
          aria-label={title}
          checked={checked}
          onChange={(e) => {
            onChange(e.target.checked);
          }}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={[
            'relative inline-flex h-6 w-11 items-center rounded-full border transition-colors duration-150',
            checked
              ? 'border-[#FFF1CC]/60 bg-gradient-to-r from-[#C69C58] to-[#F0D69E]'
              : 'border-gold/25 bg-[#09110E]',
          ].join(' ')}
        >
          <span
            className={[
              'inline-block h-4 w-4 rounded-full shadow-sm transition-transform duration-150',
              checked ? 'translate-x-5.5 bg-[#141F17]' : 'translate-x-1 bg-text-secondary',
            ].join(' ')}
          />
        </span>
      </span>
    </label>
  );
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
        <SettingSwitchRow
          icon={<Volume2 className="h-4 w-4" aria-hidden="true" />}
          title="Sound effects"
          subtitle="Card taps, deals, and challenges"
          checked={soundEffects}
          onChange={setSoundEffects}
        />

        <SettingSwitchRow
          icon={<Music className="h-4 w-4" aria-hidden="true" />}
          title="Background music"
          subtitle="Optional low-volume table loop"
          checked={backgroundMusic}
          onChange={setBackgroundMusic}
        />

        {caps.vibrationSupported ? (
          <SettingSwitchRow
            icon={<Smartphone className="h-4 w-4" aria-hidden="true" />}
            title="Vibration"
            subtitle="Subtle haptic feedback on selection"
            checked={vibration}
            onChange={setVibration}
          />
        ) : null}

        <SettingSwitchRow
          icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
          title="Reduced motion"
          subtitle="Use short fades instead of card travel"
          checked={reducedMotion}
          onChange={setReducedMotion}
        />
      </div>
    </ModalSheet>
  );
}
