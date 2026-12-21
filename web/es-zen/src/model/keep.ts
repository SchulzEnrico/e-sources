/**
 * A376 (F-282 Stufe 5, Doc A376 G2): ein Speicher-Baustein für alles, was ES-zen sich merkt.
 * Am eigenen Gerät ist das der Speicher des Browsers. Als Gast am fremden Gerät liegt alles nur im Arbeitsspeicher
 * dieses Tabs: Tab zu oder neu laden = alles weg, auf dem Gerät bleibt nichts.
 * Regel: Nie direkt `localStorage` – immer über `keep` (prüft `guest.test.ts`).
 */
let mem: Map<string, string> | null = null;

export const isGuest = (): boolean => mem !== null;
export const keep = {
  get: (k: string): string | null => (mem ? (mem.get(k) ?? null) : localStorage.getItem(k)),
  set: (k: string, v: string): void => { if (mem) mem.set(k, v); else localStorage.setItem(k, v); },
  /** A446: alle Schlüssel – zum Aufräumen (forget.ts) */
  keys: (): string[] => (mem ? [...mem.keys()] : Object.keys(localStorage)),
  remove: (k: string): void => { if (mem) mem.delete(k); else localStorage.removeItem(k); },
};
/** Ab jetzt nur noch im Arbeitsspeicher. Was vorher auf dem Gerät lag (etwa Profile des Besitzers), bleibt unberührt und ungesehen. */
export function toMemory(): void { mem = new Map(); }
/** Beim Abmelden: Arbeitsspeicher leeren (die Seite wird danach ohnehin neu geladen) */
export function forgetMemory(): void { mem?.clear(); }
