/**
 * A477 (F-80, Schritt 2): E-Sources in der Desktop-App (Ordner desktop/). Die App meldet sich über `window.esApp`;
 * im Browser fehlt es, dort ändert sich nichts.
 */

/** Fassung der App-Hülle, die zu diesem Stand gehört. Muss zu desktop/e-sources/package.json passen (a477.test.ts). */
export const DESKTOP_VERSION = '1.6.6';

type EsApp = { fassung?: string };

/** Fassung der laufenden Hülle, im Browser null */
export function desktopVersion(w: unknown = typeof window === 'undefined' ? undefined : window): string | null {
  const v = (w as { esApp?: EsApp } | undefined)?.esApp?.fassung;
  return typeof v === 'string' && /^\d+\.\d+\.\d+$/.test(v) ? v : null;
}

/** Ist die Hülle älter als die, die zu diesem Stand gehört? */
export function desktopOutdated(running: string | null, wanted: string = DESKTOP_VERSION): boolean {
  if (!running) return false;
  const a = running.split('.').map(Number);
  const b = wanted.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
}

/** A510: Unter Windows gibt es zum Erneuern der Hülle eine Zip-Datei statt der Startdatei am Mac */
export const onWindows = (ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent): boolean => /Windows NT/.test(ua);

/** Letzte Fassung für den Start ohne Internet vorhalten – nur in der App, nur gebaut, nicht im eingebetteten Fenster */
export function keepOffline(prod: boolean): void {
  if (!prod || !desktopVersion() || window.self !== window.top || !('serviceWorker' in navigator)) return;
  void navigator.storage?.persist?.().catch(() => undefined);
  void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined);
}
