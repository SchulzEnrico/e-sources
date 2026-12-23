/**
 * A482 (F-285, F-80 Schritt 6): Gast-Modus – E-Sources am fremden Rechner, ohne dass dort Schlüssel oder Daten bleiben.
 *
 * Mit `?gast` in der Adresse (und nach dem Abmelden mit `?abgemeldet`) tauscht diese Datei den Speicher des Browsers gegen
 * den Arbeitsspeicher dieses Tabs, bevor irgendein anderer Teil von E-Sources ihn liest. Darum steht ihr Import in
 * `main.tsx` ganz oben, und darum hat sie selbst keine Importe. Vorteil gegenüber einzelnen Weichen: Auch eine Stelle, die
 * später dazukommt, kann auf dem fremden Rechner nichts ablegen und sieht nichts vom Besitzer.
 *
 * Bilder, PDFs, Ton und Handschrift liegen in IndexedDB und sind nie im Abgleich. Als Gast fehlt diese Datenbank ganz, ein
 * neues Bild ginge beim Abmelden sonst verloren.
 */
export const GUEST_PARAM = 'gast';
export const LEFT_PARAM = 'abgemeldet';

const has = (k: string): boolean => {
  try {
    return typeof window !== 'undefined' && new URLSearchParams(window.location.search).has(k);
  } catch {
    return false;
  }
};
const LEFT = has(LEFT_PARAM);
const GUEST = has(GUEST_PARAM) && !LEFT;
/** Läuft diese Seite als Gast? Steht ab dem Laden fest und ändert sich nie. */
export const asGuest = (): boolean => GUEST;
/** Seite nach dem Abmelden */
export const justLeft = (): boolean => LEFT;

/** Speicher mit der Schnittstelle von localStorage, nur im Arbeitsspeicher */
export function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(String(k)) ?? null,
    setItem: (k: string, v: string) => void m.set(String(k), String(v)),
    removeItem: (k: string) => void m.delete(String(k)),
    clear: () => m.clear(),
  };
}

type Target = Record<string, unknown> & { addEventListener?: (t: string, f: (e: Event) => void, o?: boolean) => void };
/** Alles, was Spuren hinterlässt oder andere Fenster desselben Browsers erreicht */
export const CUT = ['indexedDB', 'BroadcastChannel', 'Notification', 'showDirectoryPicker', 'showOpenFilePicker', 'showSaveFilePicker'] as const;
/** Umschalten. Klappt es nicht, wirft es – dann startet E-Sources als Gast gar nicht erst. */
export function isolate(w: Target): void {
  for (const k of ['localStorage', 'sessionStorage']) {
    const s = memoryStorage();
    Object.defineProperty(w, k, { value: s, configurable: true });
    if (w[k] !== s) throw new Error(k);
  }
  for (const k of CUT) {
    if (w[k] === undefined) continue;
    Object.defineProperty(w, k, { value: undefined, configurable: true });
    if (w[k] !== undefined) throw new Error(k);
  }
  // Ein offenes E-Sources des Besitzers meldet seine Änderungen allen Tabs, mitsamt Inhalt. Hier kommt nichts davon an.
  w.addEventListener?.('storage', (e) => e.stopImmediatePropagation(), true);
}
let failed = false;
/** Ließ sich der Speicher nicht tauschen? Dann zeigt die Seite das an, statt etwas zu speichern. */
export const guestBroken = (): boolean => failed;
if (GUEST || LEFT) {
  try {
    isolate(window as unknown as Target);
  } catch {
    failed = true;
  }
}

/** Adresse der Gast-Anmeldung, ohne Schlüssel und ohne den Rest der Adresse */
export function guestUrl(href: string): string {
  const u = new URL(href);
  u.search = `?${GUEST_PARAM}`;
  u.hash = '';
  return u.toString();
}
/**
 * Eigene Apps unter derselben Adresse (ES-zen, E-Sources im Portal) lesen denselben Browser-Speicher. Als Gast öffnen sie
 * sich darum auch als Gast, sonst zeigten sie die Einträge des Besitzers.
 */
export function guestSafe(url: string, guest = GUEST, here = typeof window === 'undefined' ? '' : window.location.href): string {
  if (!guest) return url;
  try {
    const u = new URL(url, here);
    if ((u.origin !== new URL(here).origin && u.host !== 'schulzenrico.github.io') || !u.pathname.startsWith('/e-sources')) return url;
    if (!u.searchParams.has(GUEST_PARAM)) u.search = `${u.search ? `${u.search}&` : '?'}${GUEST_PARAM}`;
    return u.toString();
  } catch {
    return url;
  }
}

/** Schwebende Fenster (Launcher, ES-zen) bleiben als Gast unter der Gast-Leiste, sonst lägen Kopf und X dahinter. */
export const floatTop = (edge: number, guest = GUEST): number => (guest ? 90 : edge);
