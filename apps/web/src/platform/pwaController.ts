import { useEffect, useState } from 'react';

export interface PwaStatus {
  offlineReady: boolean;
  updateAvailable: boolean;
  applyUpdate: () => void;
}

/**
 * Safe PWA registration & update hook.
 * - Reports `offlineReady` ONLY after Workbox service worker actually activates/caches assets.
 * - Never auto-reloads during an active match; exposes `applyUpdate()` for Home/menu screens only.
 */
export function usePwaStatus(): PwaStatus {
  const [offlineReady, setOfflineReady] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    let mounted = true;

    void navigator.serviceWorker.getRegistration().then((reg) => {
      if (!mounted || !reg) return;
      if (reg.active && navigator.serviceWorker.controller) {
        setOfflineReady(true);
      }
      if (reg.waiting) {
        setWaitingWorker(reg.waiting);
      }
      reg.addEventListener('updatefound', () => {
        const next = reg.installing;
        if (!next) return;
        next.addEventListener('statechange', () => {
          if (!mounted) return;
          if (next.state === 'installed') {
            if (navigator.serviceWorker.controller) {
              setWaitingWorker(next);
            } else {
              setOfflineReady(true);
            }
          }
        });
      });
    });

    const onControllerChange = () => {
      if (mounted) setOfflineReady(true);
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    return () => {
      mounted = false;
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  const applyUpdate = () => {
    if (waitingWorker) {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      window.location.reload();
    }
  };

  return {
    offlineReady,
    updateAvailable: waitingWorker !== null,
    applyUpdate,
  };
}
