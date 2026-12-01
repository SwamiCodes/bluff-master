import { useEffect, useState } from 'react';
import { useSettingsStore } from '../stores/settingsStore';

/**
 * Honors both OS prefers-reduced-motion and the in-app reduced motion preference.
 */
export function useReducedMotionPreference(): boolean {
  const appReducedMotion = useSettingsStore((s) => s.reducedMotion);
  const [osReducedMotion, setOsReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => {
      setOsReducedMotion(event.matches);
    };
    query.addEventListener('change', onChange);
    return () => {
      query.removeEventListener('change', onChange);
    };
  }, []);

  const effective = appReducedMotion || osReducedMotion;

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = effective ? 'true' : 'false';
  }, [effective]);

  return effective;
}
