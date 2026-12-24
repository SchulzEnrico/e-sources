/**
 * A480 (F-80, Schritt 4; Entscheidungen 3 und 4): Die Desktop-App legt jeden Tag eine Sicherung in
 * „Dokumente/E-Sources Sicherungen“ ab, die letzten 14 bleiben. Ordner, Namen und Aufräumen bestimmt allein die Hülle
 * (desktop/e-sources/main.js); die Oberfläche liefert nur den Inhalt. Im Browser ist nichts davon aktiv.
 */
import { useSyncExternalStore } from 'react';
import { localDay, writeFullBackup } from './fullBackup';
import { loadFailed } from './loadGuard';
import type { Workspace } from './types';

export interface Saved {
  name: string;
  groesse: number;
  /** ms seit 1970 */
  zeit: number;
}
interface Shell {
  sicherungen?: () => Promise<Saved[]>;
  sicherungBeginnen?: () => Promise<number>;
  sicherungTeil?: (id: number, teil: Uint8Array) => Promise<boolean>;
  sicherungFertig?: (id: number) => Promise<Saved>;
  sicherungAbbrechen?: (id: number) => Promise<void>;
  sicherungenZeigen?: () => Promise<boolean>;
}
const shell = (): Shell | undefined => (typeof window === 'undefined' ? undefined : (window as { esApp?: Shell }).esApp);
/** Kann die laufende App sichern? Ab Fassung 1.2.0, nur im Hauptfenster und nicht eingebettet. */
export const canDaily = (): boolean => typeof shell()?.sicherungBeginnen === 'function' && window.self === window.top;

export interface DailyState {
  last: Saved | null;
  /** A496: Hat die App schon im Ordner nachgesehen? Vorher ist `last` keine Aussage. */
  known: boolean;
  /** Grund, wenn die letzte Sicherung nicht ging */
  error: string | null;
  busy: boolean;
}
let state: DailyState = { last: null, known: false, error: null, busy: false };
const subs = new Set<() => void>();
const set = (s: Partial<DailyState>) => {
  state = { ...state, ...s };
  subs.forEach((f) => f());
};
export const dailyNow = (): DailyState => state;
export const useDaily = (): DailyState => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => state);

/** Ist heute noch eine Sicherung fällig? */
export const dailyDue = (last: Saved | null, now: Date): boolean => !last || localDay(new Date(last.zeit)) !== localDay(now);
/** Eine leere, nie benutzte Arbeitsfläche verdrängt keine guten Sicherungen. */
export const worthSaving = (ws: Workspace, changedAt: number): boolean => changedAt > 0 || (ws.notes ?? []).length > 0;

const PART = 4 * 1024 * 1024;
/** Jetzt sichern. Läuft nie doppelt; Fehler stehen danach in `error`. */
export async function backUpNow(ws: Workspace, device: string): Promise<boolean> {
  const s = shell();
  // Nach einem Ladefehler zeigt E-Sources nur einen Ersatzstand (loadGuard.ts)
  if (!canDaily() || state.busy || loadFailed()) return false;
  set({ busy: true });
  let id = 0;
  try {
    id = await s!.sicherungBeginnen!();
    const send = async (b: Uint8Array) => {
      if (!(await s!.sicherungTeil!(id, b))) throw new Error('Schreiben');
    };
    await writeFullBackup(ws, device, async (p) => {
      for (let i = 0; i < p.length; i += PART) await send(p.slice(i, i + PART));
    });
    set({ last: await s!.sicherungFertig!(id), known: true, error: null, busy: false });
    return true;
  } catch (e) {
    await s!.sicherungAbbrechen?.(id).catch(() => undefined);
    set({ error: e instanceof Error ? e.message : String(e), busy: false });
    return false;
  }
}

/** Beim Start und danach alle 10 Minuten nachsehen, ob der Tag schon gesichert ist. */
export function watchDaily(get: () => { ws: Workspace; device: string; changedAt: number }): () => void {
  if (!canDaily()) return () => undefined;
  const look = async () => {
    try {
      const last = (await shell()!.sicherungen!())[0] ?? null;
      set({ last, known: true });
      const g = get();
      if (dailyDue(last, new Date()) && worthSaving(g.ws, g.changedAt)) await backUpNow(g.ws, g.device);
    } catch (e) {
      set({ error: e instanceof Error ? e.message : String(e) });
    }
  };
  // A496: Die letzte Sicherung sofort nennen, gesichert wird erst nach 15 s. Geht das Lesen nicht, meldet es `look`.
  void Promise.resolve(shell()!.sicherungen!()).then((alle) => state.known || set({ last: alle[0] ?? null, known: true }), () => undefined);
  const first = window.setTimeout(() => void look(), 15_000);
  const every = window.setInterval(() => void look(), 10 * 60_000);
  return () => (window.clearTimeout(first), window.clearInterval(every));
}
export const showBackups = (): Promise<boolean> => shell()?.sicherungenZeigen?.() ?? Promise.resolve(false);
