/** A353: Meldungen im Browser; am Entwicklungs-Server legt ES-zen sie zusätzlich von selbst in docs/Briefkasten/ ab. */
import { useSyncExternalStore } from 'react';
import { type Feedback, boxFile, cleanList } from './feedback';

const KEY = 'esource.zen.feedback.v1';
const GONE = 'esource.zen.feedback.weg.v1';
const BOX = '/__briefkasten/an-Claude-ES-zen.json';
const read = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
let list: Feedback[] = cleanList(read(KEY));
/** Liegen die Meldungen im Projektordner? null = noch nicht geprüft oder kein Entwicklungs-Server */
let boxed: boolean | null = null;
const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());
const sub = (f: () => void) => { subs.add(f); return () => void subs.delete(f); };
export const useFeedback = (): Feedback[] => useSyncExternalStore(sub, () => list);
export const useBoxed = (): boolean | null => useSyncExternalStore(sub, () => boxed);

/** Rückgabe: gespeichert? */
export function setFeedback(f: (l: Feedback[]) => Feedback[]): boolean {
  const now = cleanList(read(KEY)); // Stand eines zweiten Fensters zählt mit
  const next = f(now);
  const lost = now.filter((x) => !next.some((y) => y.id === x.id)).map((x) => x.id);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    if (lost.length) localStorage.setItem(GONE, JSON.stringify([...((read(GONE) as string[] | null) ?? []), ...lost].slice(-200)));
  } catch { return false; }
  list = next;
  tell();
  void toBox();
  return true;
}
export async function toBox(): Promise<void> {
  if (!import.meta.env.DEV) return;
  const gone = (read(GONE) as string[] | null) ?? [];
  if (!list.length && !gone.length) return;
  try {
    const old = await fetch(BOX, { cache: 'no-store' });
    const data: unknown = old.ok ? await old.json() : null;
    const r = await fetch(BOX, { method: 'PUT', body: JSON.stringify(boxFile(data, list, gone, new Date().toISOString()), null, 1) });
    boxed = r.ok;
  } catch { boxed = false; }
  tell();
}
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === KEY) { list = cleanList(read(KEY)); tell(); } });
