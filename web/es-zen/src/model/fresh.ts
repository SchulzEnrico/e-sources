/**
 * Neue Fassung erkennen (F-282, 17.12.): Nach dem Veröffentlichen lief auf offenen Geräten die alte Fassung weiter, ohne dass man es sah.
 * Die Startseite nennt ihr Skript mit Prüfsumme im Namen – steht dort ein anderer Name als in der laufenden Seite, gibt es etwas Neues.
 */
import { useSyncExternalStore } from 'react';

export const mainScript = (html: string): string => /<script[^>]+type="module"[^>]*\ssrc="([^"]+)"/i.exec(html)?.[1] ?? /<script[^>]+src="([^"]+)"[^>]*type="module"/i.exec(html)?.[1] ?? '';
/** Nur echte Unterschiede: eine Fehlerseite oder Anmeldeseite (WLAN im Café) nennt kein Skript von ES-zen */
export const isNewer = (mine: string, theirs: string): boolean => !!mine && !!theirs && /\/es-zen\/assets\//.test(theirs) && mine !== theirs;

let fresh = false;
let last = 0;
const subs = new Set<() => void>();
async function look(): Promise<void> {
  if (fresh || Date.now() - last < 60_000 || document.visibilityState !== 'visible') return;
  last = Date.now();
  try {
    // Mit Zusatz in der Adresse: „./“ allein beantwortet sw.js aus seinem Speicher – mit der alten Fassung
    const r = await fetch(`./?neu=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok || !isNewer(mainScript(document.documentElement.outerHTML), mainScript(await r.text()))) return;
    fresh = true;
    subs.forEach((f) => f());
  } catch { /* ohne Internet: später wieder */ }
}
export function startFresh(): void {
  void look();
  window.addEventListener('focus', () => void look());
  document.addEventListener('visibilitychange', () => void look());
  window.setInterval(() => void look(), 5 * 60_000);
}
export const useFresh = (): boolean => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => fresh);
/** Neu laden holt die Startseite immer frisch aus dem Netz (sw.js: Seitenaufrufe zuerst aus dem Netz) */
export async function loadFresh(): Promise<void> {
  try { await (await navigator.serviceWorker?.getRegistration())?.update(); } catch { /* neu laden hilft trotzdem */ }
  location.reload();
}
