import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface UserSettings {
  /** Approved default: ON (PROJECT.md §13.1, GAME-RULES.md §2) */
  soundEffects: boolean;
  /** Approved default: OFF (PROJECT.md §13.1, GAME-RULES.md §2) */
  backgroundMusic: boolean;
  /** Optional on supported devices only */
  vibration: boolean;
  /** In-app reduced motion preference (OR-ed with OS preference) */
  reducedMotion: boolean;
}

interface SettingsStore extends UserSettings {
  setSoundEffects: (enabled: boolean) => void;
  setBackgroundMusic: (enabled: boolean) => void;
  setVibration: (enabled: boolean) => void;
  setReducedMotion: (enabled: boolean) => void;
  resetDefaults: () => void;
}

export const DEFAULT_SETTINGS: UserSettings = {
  soundEffects: true,
  backgroundMusic: false,
  vibration: false,
  reducedMotion: false,
};

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setSoundEffects: (soundEffects) => set({ soundEffects }),
      setBackgroundMusic: (backgroundMusic) => set({ backgroundMusic }),
      setVibration: (vibration) => set({ vibration }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      resetDefaults: () => set({ ...DEFAULT_SETTINGS }),
    }),
    {
      name: 'free-arena-settings-v1',
    },
  ),
);
