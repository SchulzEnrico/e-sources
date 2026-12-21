/** A449: Läuft gerade ein Training? Nur im Arbeitsspeicher wie das angefangene Training selbst – alle Fenster und die Seite zeigen damit dieselbe Uhr */
import { useSyncExternalStore } from 'react';
export interface TrainRun { since: number; plan: string; day: string }
let run: TrainRun | null = null; const subs = new Set<() => void>();
export function setRun(x: TrainRun | null): void { if (run === x || (run && x && run.since === x.since && run.plan === x.plan && run.day === x.day)) return; run = x; subs.forEach((f) => f()); }
const sub = (f: () => void) => { subs.add(f); return () => void subs.delete(f); };
export const useRun = (): TrainRun | null => useSyncExternalStore(sub, () => run);
/** „07:05“, ab einer Stunde „1:07:05“ */
export function runText(ms: number): string { const s = Math.max(0, Math.floor(ms / 1000)); const p = (n: number) => String(n).padStart(2, '0'); const h = Math.floor(s / 3600); return `${h ? `${h}:` : ''}${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; }
/** Zum Vorlesen, ohne Sekunden */
export function runSay(ms: number): string { const m = Math.max(0, Math.floor(ms / 60000)); const h = Math.floor(m / 60); const r = m % 60; return m < 1 ? 'seit weniger als einer Minute' : `seit ${[h && `${h} ${h === 1 ? 'Stunde' : 'Stunden'}`, r && `${r} ${r === 1 ? 'Minute' : 'Minuten'}`].filter(Boolean).join(' und ')}`; }
