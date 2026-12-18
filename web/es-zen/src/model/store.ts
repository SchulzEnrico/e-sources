/**
 * A353 (F-282, G2/G3): Speicher von ES-zen – eigener Schlüssel, getrennt von E-Sources. Jede Änderung liest zuerst den
 * gespeicherten Stand: zwei offene Fenster überschreiben sich nicht gegenseitig.
 */
import { useSyncExternalStore } from 'react';
import { EMPTY, type State, cleanState } from './data';
import { isGuest, keep } from './keep';

export const KEY = 'esource.zen.v1';
let raw: string | null = null;
let state: State = EMPTY;
let problem: 'full' | 'off' | null = null;
const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());

function pull(): State {
  if (problem) return state; // Speichern ging zuletzt nicht – der Stand im Fenster ist der neuere
  let text: string | null = null;
  try { text = keep.get(KEY); } catch { problem = 'off'; return state; }
  if (text !== raw || text === null) {
    raw = text;
    if (text === null) return (state = EMPTY);
    try { state = cleanState(JSON.parse(text)); } catch {
      // Unlesbarer Stand wird nie stillschweigend überschrieben
      try { keep.set(`${KEY}.unlesbar`, text); } catch { /* kein Platz */ }
      state = EMPTY;
    }
  }
  return state;
}
pull();

export function update(f: (s: State) => State): void {
  const old = pull();
  const next = f(old);
  if (next === old) return;
  state = next;
  const text = JSON.stringify(next);
  try { keep.set(KEY, text); raw = text; problem = null; } catch (e) { problem = (e as { name?: string }).name === 'SecurityError' ? 'off' : 'full'; }
  tell();
}
if (typeof window !== 'undefined') {
  // Als Gast (A376) gehören Änderungen in anderen Tabs dem Besitzer des Geräts, nicht dieser Sitzung
  window.addEventListener('storage', (e) => { if (!isGuest() && (e.key === KEY || e.key === null)) { pull(); tell(); } });
  // Safari und Chrome räumen ungenutzte Seiten sonst irgendwann auf
  void navigator.storage?.persist?.().catch(() => undefined);
}
/** A376: nach dem Wechsel in den Gast-Speicher neu lesen – dort ist anfangs nichts, die Profile des Geräts bleiben ungesehen */
export function restart(): void { raw = null; problem = null; state = EMPTY; pull(); tell(); }
const sub = (f: () => void) => { subs.add(f); return () => void subs.delete(f); };
/** A356: für den Abgleich – Stand und Änderungen außerhalb der Oberfläche */
export const current = (): State => pull();
export const onChange = sub;
export const useZen = (): State => useSyncExternalStore(sub, () => state);
export const useProblem = (): 'full' | 'off' | null => useSyncExternalStore(sub, () => problem);
