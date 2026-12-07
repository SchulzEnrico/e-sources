/**
 * F-90 / F-107 (V186, Doc „V186 – Fokus-Timer und Zeit auf Vorgängen“, Option B, T1–T10):
 * Fokus-Timer – eine Fokus-Phase (25 min), danach Pause (5 min, nach jeder 4. Phase 15 min). Einer zur Zeit (T10).
 * Ist er an eine Karte gebunden (Notiz, To-do, Kanban, Projektvorgang), bucht E-Sources die tatsächlich gelaufenen
 * Fokus-Minuten (ohne Anhalten, ohne Pausen; unter 1 Minute nichts) als Eintrag auf die Karte (T6, T7).
 * Ist-Aufwand (`effort.actual`, Stunden) bleibt die Zahl, mit der Projekt, Ressourcen und Earned Value rechnen;
 * die Einträge (`timeLog`) machen sie nachvollziehbar. Alte Ist-Werte bleiben als Eintrag „von Hand“ (T8).
 * Regel „Pause nach 90 Minuten“ (T9): Hinweis am Ort, keine Sperre – eingebaute Regel `pause` (Cockpit › Regeln).
 */
import type { Note, TimeEntry, Workspace } from './types';

export interface FocusCfg {
  /** Minuten je Fokus-Phase, Pause, lange Pause; lange Pause nach so vielen Phasen. */
  focus: number;
  pause: number;
  long: number;
  every: number;
}

/** T3: 25 / 5 / 15, nach 4 Phasen die lange Pause. */
export const FOCUS_DEFAULT: FocusCfg = { focus: 25, pause: 5, long: 15, every: 4 };
/** T9: so viele Minuten Fokus ohne Pause → Hinweis. */
export const BREAK_AFTER = 90;
/** T6: kürzer wird nicht gebucht. */
export const MIN_BOOK = 1;
export const MIN = 60_000;

export type Phase = 'focus' | 'pause';

export interface FocusTimer {
  phase: Phase;
  /** Gebundene Karte (Notiz-Id), sonst frei. */
  note?: string;
  /** Beginn der Phase (ms) und geplante Länge (ms). */
  start: number;
  length: number;
  /** Angehalten seit (ms); `held` = schon angehaltene Zeit dieser Phase. */
  heldAt?: number;
  held: number;
  /** Abgeschlossene Fokus-Phasen heute (für die lange Pause) und der Tag dazu. */
  rounds: number;
  day: string;
  /** Fokus-Minuten ohne Pause dazwischen (T9), vor dieser Phase. */
  streak: number;
  /** Hinweis „Pause“ für diese Strecke schon gezeigt. */
  told?: true;
  /** V196 (eigene Regeln): höchste Schwelle in Minuten, für die der Hinweis in dieser Strecke schon kam. */
  toldAt?: number;
}

/** V196: was Fokus-Timer und Countdowns gemeinsam haben – Beginn, Länge, Anhalten. */
export interface Run {
  start: number;
  length: number;
  heldAt?: number;
  held: number;
}

const dayOf = (now: number) => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const clampMin = (v: unknown, lo: number, hi: number, def: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : def);

/** Einstellungen säubern (1–180 min, lange Pause alle 2–10 Phasen). */
export function cleanCfg(v: unknown): FocusCfg {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  return {
    focus: clampMin(o.focus, 1, 180, FOCUS_DEFAULT.focus),
    pause: clampMin(o.pause, 1, 60, FOCUS_DEFAULT.pause),
    long: clampMin(o.long, 1, 90, FOCUS_DEFAULT.long),
    every: clampMin(o.every, 2, 10, FOCUS_DEFAULT.every),
  };
}

/** Gelaufene Zeit der Phase in ms (ohne Anhalten). */
export function elapsed(t: Run, now: number): number {
  const stop = t.heldAt ?? now;
  return Math.max(0, Math.min(t.length, stop - t.start - t.held));
}
/** Restzeit in ms. */
export const remaining = (t: Run, now: number) => Math.max(0, t.length - elapsed(t, now));
/** Restzeit als „mm:ss“ (über eine Stunde „h:mm:ss“). */
export function clock(ms: number): string {
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
}

/** Fokus-Phase starten (T2); läuft schon eine, wird sie ersetzt – vorher `stop` buchen lassen. */
export function startFocus(prev: FocusTimer | undefined, now: number, cfg: FocusCfg = FOCUS_DEFAULT, note?: string): FocusTimer {
  const day = dayOf(now);
  const same = prev && prev.day === day;
  return {
    phase: 'focus',
    ...(note ? { note } : {}),
    start: now,
    length: cfg.focus * MIN,
    held: 0,
    rounds: same ? prev.rounds : 0,
    day,
    // Pause übersprungen bzw. direkt neu gestartet: die Strecke läuft weiter
    streak: prev && prev.phase === 'focus' ? prev.streak + elapsed(prev, now) / MIN : 0,
    ...(prev?.told && prev.phase === 'focus' ? { told: true as const } : {}),
    ...(prev?.toldAt && prev.phase === 'focus' ? { toldAt: prev.toldAt } : {}),
  };
}

export function hold<T extends Run>(t: T, now: number): T {
  return t.heldAt !== undefined ? t : { ...t, heldAt: now };
}
export function resume<T extends Run>(t: T, now: number): T {
  if (t.heldAt === undefined) return t;
  const { heldAt, ...rest } = t;
  return { ...rest, held: t.held + (now - heldAt) } as T;
}

/** Minuten, die eine Fokus-Phase bis jetzt gebracht hat (gerundet; unter MIN_BOOK = 0). Pausen bringen 0. */
export function bookable(t: FocusTimer, now: number): number {
  if (t.phase !== 'focus') return 0;
  const m = Math.round(elapsed(t, now) / MIN);
  return m >= MIN_BOOK ? m : 0;
}

/** Was ein Schritt des Timers ergibt: neuer Stand (undefined = aus), zu buchende Minuten, Ereignis für die Meldung. */
export interface Step {
  t?: FocusTimer;
  book?: { note: string; min: number };
  event?: 'focusEnd' | 'pauseEnd' | 'stopped' | 'break';
  /** V196: bei `break` die erreichte Schwelle in Minuten (für den Satz an der Uhr). */
  breakMin?: number;
}

/** Stopp (T6): bucht die gelaufenen Minuten der Fokus-Phase, Timer aus. */
export function stop(t: FocusTimer, now: number): Step {
  const min = bookable(t, now);
  return { ...(t.note && min ? { book: { note: t.note, min } } : {}), event: 'stopped' };
}

/** Pause beginnen (Phasenende oder Knopf „Pause jetzt“): bucht die Fokus-Minuten, zählt die Runde. */
export function toPause(t: FocusTimer, now: number, cfg: FocusCfg = FOCUS_DEFAULT): Step {
  const min = bookable(t, now);
  const rounds = t.phase === 'focus' ? t.rounds + 1 : t.rounds;
  const long = rounds > 0 && rounds % cfg.every === 0;
  const next: FocusTimer = {
    phase: 'pause',
    ...(t.note ? { note: t.note } : {}),
    start: now,
    length: (long ? cfg.long : cfg.pause) * MIN,
    held: 0,
    rounds,
    day: t.day,
    streak: 0,
  };
  return { t: next, ...(t.note && min ? { book: { note: t.note, min } } : {}), event: 'focusEnd' };
}

/**
 * Uhr-Schritt (jede Sekunde): Phasenende → Pause bzw. aus; Pausenregel (T9) einmal je Strecke.
 * V196: `breakRule` darf eine Liste von Schwellen in Minuten sein (eingebaute 90 und eigene Regeln) – je Schwelle
 * einmal je Strecke; `true` = nur 90, `false` = keine.
 */
export function tick(t: FocusTimer, now: number, cfg: FocusCfg = FOCUS_DEFAULT, breakRule: boolean | readonly number[] = true): Step {
  if (t.heldAt !== undefined) return { t };
  if (remaining(t, now) <= 0) {
    if (t.phase === 'focus') return toPause(t, now, cfg);
    return { event: 'pauseEnd' };
  }
  const marks = breakRule === true ? [BREAK_AFTER] : breakRule === false ? [] : breakRule;
  if (t.phase === 'focus' && marks.length) {
    const told = t.toldAt ?? (t.told ? BREAK_AFTER : 0);
    const streak = t.streak + elapsed(t, now) / MIN;
    const due = marks.filter((m) => m > told && m <= streak);
    if (due.length) {
      const top = Math.max(...due);
      return { t: { ...t, told: true, toldAt: Math.max(top, told) }, event: 'break', breakMin: top };
    }
  }
  return { t };
}

/** Ist ein lange Pause fällig (Anzeige „lange Pause“)? */
export const isLongPause = (t: FocusTimer, cfg: FocusCfg = FOCUS_DEFAULT) => t.phase === 'pause' && t.length >= cfg.long * MIN && cfg.long > cfg.pause;

// ------------------------------------------------------------------ Einträge (T7, T8)

const r2 = (h: number) => Math.round(h * 100) / 100;

/** Einträge einer Notiz; alte Ist-Werte ohne Einträge erscheinen als ein Eintrag „von Hand“ (ohne Tag). */
export function logOf(n: Pick<Note, 'timeLog' | 'effort'>): TimeEntry[] {
  if (n.timeLog?.length) return n.timeLog;
  const a = n.effort?.actual;
  return a ? [{ day: '', min: Math.round(a * 60), src: 'hand' }] : [];
}

/** Summe der Einträge in Stunden. */
export const sumHours = (log: readonly TimeEntry[]) => r2(log.reduce((s, e) => s + e.min, 0) / 60);

/** Minuten auf eine Notiz buchen: Eintrag anhängen, Ist = Summe. Gibt null, wenn die Notiz fehlt oder min ≤ 0. */
export function bookNote(n: Note, min: number, now: number, src: TimeEntry['src'] = 'timer', person?: string): Note | null {
  if (!(min > 0)) return null;
  const log = [...logOf(n), { day: dayOf(now), min: Math.round(min), src, ...(person ? { person } : {}) }];
  return { ...n, timeLog: log, effort: { ...n.effort, actual: sumHours(log) } };
}

/** T8: Ist von Hand geändert → die Differenz als Eintrag „von Hand“ (nur, wenn es schon Einträge gibt). */
export function handDiff(prev: Note, next: Note, now: number): Note {
  if (!prev.timeLog?.length) return next;
  const before = prev.effort?.actual ?? 0;
  const after = next.effort?.actual ?? 0;
  if (r2(before) === r2(after) || next.timeLog !== prev.timeLog) return next;
  const min = Math.round((after - before) * 60);
  if (!min) return next;
  const log = [...prev.timeLog, { day: dayOf(now), min, src: 'hand' as const }];
  return { ...next, timeLog: log };
}

/** Workspace: Minuten auf eine Notiz buchen (Zeitpunkt `changed` wird gesetzt). */
export function book(ws: Workspace, noteId: string, min: number, now: number): Workspace {
  const notes = ws.notes ?? [];
  const i = notes.findIndex((n) => n.id === noteId);
  if (i < 0) return ws;
  const out = bookNote(notes[i], min, now);
  if (!out) return ws;
  const next = notes.slice();
  next[i] = { ...out, changed: now };
  return { ...ws, notes: next };
}

/** Rückgängig einer Buchung: letzten Eintrag mit diesen Minuten entfernen, Ist neu rechnen. */
export function unbook(ws: Workspace, noteId: string, min: number): Workspace {
  const notes = ws.notes ?? [];
  const i = notes.findIndex((n) => n.id === noteId);
  const n = notes[i];
  if (!n?.timeLog?.length) return ws;
  const j = n.timeLog.map((e) => e.src === 'timer' && e.min === min).lastIndexOf(true);
  if (j < 0) return ws;
  const log = n.timeLog.filter((_, k) => k !== j);
  const h = sumHours(log);
  const effort = { ...n.effort, ...(h ? { actual: h } : {}) };
  if (!h) delete effort.actual;
  const out: Note = { ...n, ...(log.length ? { timeLog: log } : {}), ...(Object.keys(effort).length ? { effort } : {}) };
  if (!log.length) delete out.timeLog;
  if (!Object.keys(effort).length) delete out.effort;
  const next = notes.slice();
  next[i] = out;
  return { ...ws, notes: next };
}

/** Einträge säubern (Laden): Tag JJJJ-MM-TT oder '', Minuten ganzzahlig ≠ 0, Herkunft timer/hand; höchstens 500. */
export function cleanLog(v: unknown): TimeEntry[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: TimeEntry[] = [];
  for (const e of v) {
    if (!e || typeof e !== 'object') continue;
    const o = e as Record<string, unknown>;
    const day = typeof o.day === 'string' && (o.day === '' || /^\d{4}-\d{2}-\d{2}$/.test(o.day)) ? o.day : null;
    const min = typeof o.min === 'number' && Number.isFinite(o.min) ? Math.round(o.min) : 0;
    const src = o.src === 'hand' ? 'hand' : o.src === 'timer' ? 'timer' : null;
    if (day === null || !min || !src) continue;
    out.push({ day, min, src, ...(typeof o.person === 'string' && o.person ? { person: o.person } : {}) });
  }
  return out.length ? out.slice(-500) : undefined;
}

/** Timer säubern (Laden aus dem Speicher des Geräts). */
export function cleanTimer(v: unknown): FocusTimer | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const o = v as Record<string, unknown>;
  const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : null);
  const start = num(o.start);
  const length = num(o.length);
  if ((o.phase !== 'focus' && o.phase !== 'pause') || start === null || !length || typeof o.day !== 'string') return undefined;
  const heldAt = num(o.heldAt);
  return {
    phase: o.phase,
    ...(typeof o.note === 'string' && o.note ? { note: o.note } : {}),
    start,
    length,
    ...(heldAt !== null ? { heldAt } : {}),
    held: num(o.held) ?? 0,
    rounds: num(o.rounds) ?? 0,
    day: o.day,
    streak: num(o.streak) ?? 0,
    ...(o.told === true ? { told: true as const } : {}),
    ...(num(o.toldAt) ? { toldAt: num(o.toldAt) as number } : {}),
  };
}
