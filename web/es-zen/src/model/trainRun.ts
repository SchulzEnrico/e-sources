/**
 * A449: Läuft gerade ein Training? Alle Fenster und die Seite zeigen damit dieselbe Uhr.
 * A450 (F-282): Angefangene Trainings liegen auf dem Gerät, bis „Fertig“ oder „Verwerfen“ – vorher waren nach einem Neuladen (oder wenn das iPhone
 * die App beendet) Uhr und alle mit „Wert speichern“ gespeicherten Werte weg. Je Person, Plan und Tag eines, nie im Profil, nie im Abgleich.
 * Als Gast nur im Arbeitsspeicher (`keep`). Beim Löschen des Profils räumt `forget.ts` auf.
 */
import { useSyncExternalStore } from 'react';
import { keep } from './keep';
import { current } from './store';
import { MAX, minutesBetween, type Plan, planOf } from './training';

export type Vals = Record<string, { v: number[]; kg?: number; /** A413: Band oder Hilfsmittel an diesem Tag */ band?: string }>;
export interface TrainRun {
  plan: string; day: string; /** Uhr läuft seit */ since: number | null; /** A449: angehalten – Beginn der stehenden Uhr, „Weiter“ holt sie zurück */ held?: number;
  /** A451: angehalten um – ohne diese Angabe (vor A451) ist die gemessene Zeit nicht bekannt */ stop?: number; /** A451: Pausen in ms, zählen nicht mit */ off?: number;
  /** Beginn, wenn die Uhr nach `STALE_MS` von selbst stehen blieb */ from?: number; /** von Hand gewählte Dauer */ min?: number;
  vals: Vals; /** A413: mit „Wert speichern“ gespeichert – nur das zählt */ saved: Vals; /** A413: eigene Reihenfolge in diesem Training */ local?: Plan;
  /** A413: zugeklappte Übungen */ shut: string[]; /** A416: ausdrücklich „Nicht gemacht“ */ skip: string[]; /** zuletzt geändert */ at: number;
}
export const RUN_KEY = 'esource.zen.training.v1';
/** Danach ist die Uhr sicher nur vergessen worden: Sie bleibt stehen, die Werte bleiben */
export const STALE_MS = 12 * 3_600_000;
type Box = Record<string, TrainRun[]>;
/** A451: Stand der Uhr */
export type RunClock = Pick<TrainRun, 'held' | 'stop' | 'off'> & { since: number | null };
/** A451 (F-282): gemessene Zeit ohne Pausen, laufend oder angehalten – vorher zeigte die angehaltene Uhr 00:00, und „Fertig“ speicherte keine Dauer. `null`: keine Uhr */
export const runMs = (r: RunClock, now = Date.now()): number | null => (r.since ? Math.max(0, now - r.since - (r.off ?? 0)) : r.held && r.stop ? Math.max(0, r.stop - r.held - (r.off ?? 0)) : null);
/** A451: Dauer für „Fertig“ in Minuten. Unter einer Minute angehalten war es ein Versehen */
export const runMinutes = (r: RunClock, now = Date.now()): number | undefined => { const ms = runMs(r, now); return ms === null || (!r.since && ms < 60_000) ? undefined : minutesBetween(0, ms); };
export const holdRun = (r: RunClock, now = Date.now()): RunClock => (r.since ? { since: null, held: r.since, stop: now, ...(r.off ? { off: r.off } : {}) } : r);
export const goOn = (r: RunClock, now = Date.now()): RunClock => { if (!r.held) return r; const off = (r.off ?? 0) + (r.stop ? Math.max(0, now - r.stop) : 0); return { since: r.held, ...(off ? { off } : {}) }; };

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const ids = (x: unknown): string[] => (Array.isArray(x) ? x.filter((y): y is string => typeof y === 'string') : []);
const time = (x: unknown): number | undefined => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : undefined);
const cleanVals = (x: unknown): Vals => Object.fromEntries(Object.entries(isObj(x) ? x : {}).flatMap(([id, y]) => {
  if (!isObj(y) || !Array.isArray(y.v)) return [];
  // Lücken bleiben Lücken (nur Satz 2 gedreht): JSON macht daraus `null`
  const v: number[] = []; y.v.slice(0, MAX.sets).forEach((n, i) => { if (typeof n === 'number' && Number.isFinite(n) && n >= 0) v[i] = n; });
  return [[id, { v, ...(typeof y.kg === 'number' && Number.isFinite(y.kg) && y.kg >= 0 ? { kg: y.kg } : {}), ...(typeof y.band === 'string' ? { band: y.band } : {}) }]];
}));
function cleanRun(x: unknown, now: number): TrainRun[] {
  if (!isObj(x) || typeof x.plan !== 'string' || typeof x.day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(x.day)) return [];
  let since = time(x.since) ?? null; let held = time(x.held); let from = time(x.from); const min = time(x.min); let off = time(x.off); const stop = held && (time(x.stop) ?? 0) >= held ? time(x.stop) : undefined;
  if (since && now - since - (off ?? 0) > STALE_MS) { from = since; since = null; } if (held && !stop && now - held > STALE_MS) { from ??= held; held = undefined; } if (!since && !held) off = undefined; // A451: Eine angehaltene Uhr läuft nicht weiter und veraltet deshalb nicht
  const l = x.local; const local = isObj(l) && Array.isArray(l.ex) && l.ex.every((e) => isObj(e) && typeof e.id === 'string' && typeof e.name === 'string') ? (l as unknown as Plan) : undefined;
  return [{ plan: x.plan, day: x.day, since, ...(held ? { held } : {}), ...(stop ? { stop } : {}), ...(off ? { off } : {}), ...(from ? { from } : {}), ...(min ? { min: Math.min(MAX.min, min) } : {}), vals: cleanVals(x.vals), saved: cleanVals(x.saved), ...(local ? { local } : {}), shut: ids(x.shut), skip: ids(x.skip), at: time(x.at) ?? now }];
}
export function readRuns(text: string | null, now = Date.now()): Box {
  try { const x = JSON.parse(text ?? '{}') as unknown; return Object.fromEntries(Object.entries(isObj(x) ? x : {}).map(([pid, l]) => [pid, (Array.isArray(l) ? l : []).flatMap((r) => cleanRun(r, now))])); } catch { return {}; }
}

let raw: string | null | undefined; let box: Box = {}; const NONE: TrainRun[] = []; const subs = new Set<() => void>(); const tell = () => subs.forEach((f) => f());
/** Kein Platz oder Speicher aus: `raw` bleibt der alte Stand, das Training läuft im Arbeitsspeicher weiter */
function pull(): Box { let t: string | null = null; try { t = keep.get(RUN_KEY); } catch { return box; } if (t !== raw) { raw = t; box = readRuns(t); } return box; }
function put(next: Box): void {
  box = Object.fromEntries(Object.entries(next).filter(([, l]) => l.length));
  try { if (Object.keys(box).length) { const t = JSON.stringify(box); keep.set(RUN_KEY, t); raw = t; } else { keep.remove(RUN_KEY); raw = null; } } catch { /* siehe oben */ }
  tell();
}
/** Hat jemand wirklich etwas getan? Nur geöffnet und wieder geschlossen ist kein angefangenes Training. */
export const begun = (r: Omit<TrainRun, 'at'>): boolean => !!(r.since || r.held || r.from || r.min || r.local || r.skip.length || Object.keys(r.saved).length || Object.keys(r.vals).length);
const same = (r: { plan: string; day: string }, plan: string, day: string) => r.plan === plan && r.day === day;
/** Angefangene Trainings einer Person, das zuletzt geänderte zuerst. Pläne, die es nicht mehr gibt, zählen nicht. */
export const runsOf = (p: { id: string } & Parameters<typeof planOf>[0]): TrainRun[] => (pull()[p.id] ?? NONE).filter((r) => planOf(p, r.plan)).sort((a, b) => b.at - a.at);
export const runAt = (pid: string, plan: string, day: string): TrainRun | undefined => (pull()[pid] ?? NONE).find((r) => same(r, plan, day));
export function putRun(pid: string, r: Omit<TrainRun, 'at'>, at = Date.now()): void {
  const b = pull(); const l = b[pid] ?? NONE; const old = l.find((x) => same(x, r.plan, r.day));
  if (!begun(r)) { if (old) dropRun(pid, r.plan, r.day); return; }
  if (old && JSON.stringify({ ...old, at: 0 }) === JSON.stringify({ ...r, at: 0 })) return;
  put({ ...b, [pid]: [...l.filter((x) => x !== old), { ...r, at }] });
}
/** Nach „Fertig“, „Verwerfen“ oder mit dem Plan (`day` weglassen: alle Tage) */
export function dropRun(pid: string, plan: string, day?: string): void { const b = pull(); const l = b[pid]; if (l?.some((r) => r.plan === plan && (!day || r.day === day))) put({ ...b, [pid]: l.filter((r) => r.plan !== plan || (!!day && r.day !== day)) }); }

const sub = (f: () => void) => { subs.add(f); return () => void subs.delete(f); };
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === RUN_KEY || e.key === null) tell(); });
/** Die laufende Uhr der Person, deren Profil offen ist */
export function runNow(): TrainRun | null { const s = current(); const p = s.profiles.find((x) => x.id === s.active); if (!p) return null; return (pull()[p.id] ?? NONE).reduce<TrainRun | null>((a, r) => (r.since && planOf(p, r.plan) && (!a || r.since > a.since!) ? r : a), null); }
export const useRun = (): TrainRun | null => useSyncExternalStore(sub, runNow);
/** Neu zeichnen, sobald sich ein angefangenes Training ändert */
export const useRuns = (p: Parameters<typeof runsOf>[0]): TrainRun[] => { useSyncExternalStore(sub, pull); return runsOf(p); };
/** „07:05“, ab einer Stunde „1:07:05“ */
export function runText(ms: number): string { const s = Math.max(0, Math.floor(ms / 1000)); const p = (n: number) => String(n).padStart(2, '0'); const h = Math.floor(s / 3600); return `${h ? `${h}:` : ''}${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; }
/** Zum Vorlesen, ohne Sekunden */
export function runSay(ms: number): string { const m = Math.max(0, Math.floor(ms / 60000)); const h = Math.floor(m / 60); const r = m % 60; return m < 1 ? 'seit weniger als einer Minute' : `seit ${[h && `${h} ${h === 1 ? 'Stunde' : 'Stunden'}`, r && `${r} ${r === 1 ? 'Minute' : 'Minuten'}`].filter(Boolean).join(' und ')}`; }
