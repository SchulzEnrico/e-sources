/** Bildschirm anlassen, solange etwas offen ist – wo der Browser es kann. Nach dem Zurückkehren in die App neu, der Browser gibt die Sperre beim Verlassen frei. */
import { useEffect } from 'react';

interface Lock { release: () => Promise<void> }
export function useAwake() {
  useEffect(() => {
    let lock: Lock | null = null; let gone = false;
    const keep = () => {
      if (document.visibilityState !== 'visible' || gone) return;
      void (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<Lock> } }).wakeLock?.request('screen').then((l) => { if (gone) void l.release(); else lock = l; }).catch(() => undefined);
    };
    keep();
    document.addEventListener('visibilitychange', keep);
    return () => { gone = true; document.removeEventListener('visibilitychange', keep); void lock?.release().catch(() => undefined); };
  }, []);
}
