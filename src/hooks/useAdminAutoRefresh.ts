import { useEffect, useRef } from 'react';

export const ADMIN_SYNC_EVENT = 'wh-admin-sync-now';

export function triggerAdminSyncNow(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ADMIN_SYNC_EVENT));
  }
}

export function useAdminAutoRefresh(
  onRefresh: () => void | Promise<unknown>,
  intervalMs = 25000
): void {
  const callbackRef = useRef(onRefresh);
  const lastRunAtRef = useRef<number>(Date.now());

  useEffect(() => {
    callbackRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const runIfStale = (minGapMs: number) => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastRunAtRef.current < minGapMs) return;
      lastRunAtRef.current = now;
      Promise.resolve(callbackRef.current()).catch(() => undefined);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        runIfStale(4000);
      }
    };

    const handleFocus = () => {
      runIfStale(4000);
    };

    const handleManualSync = () => {
      lastRunAtRef.current = Date.now();
      Promise.resolve(callbackRef.current()).catch(() => undefined);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);
    window.addEventListener(ADMIN_SYNC_EVENT, handleManualSync);

    const timer = window.setInterval(() => {
      runIfStale(Math.max(10000, intervalMs - 1000));
    }, intervalMs);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener(ADMIN_SYNC_EVENT, handleManualSync);
      window.clearInterval(timer);
    };
  }, [intervalMs]);
}
