/**
 * V196 (F-90 Rest, F-91; Doc „V195 – Mehrere Timer, eigene Regeln und Team-Timer“, Option B, M1–M11):
 * - Mehrere Timer gleichzeitig, höchstens 5, davon 1 Fokus-Timer (M2). Arten: Fokus (bucht, dunkelt ab – wie V186),
 *   Countdown (Termin, Pause, freie Minuten – erinnert nur) und Gemeinsam (Team, Phasen wie Fokus) (M3).
 * - Countdown: „Noch 5 min“ und „Fertig“ als Meldung an der Uhr (M6).
 * - Gemeinsamer Timer: Teilnehmer aus dem Cockpit „Personen“, läuft auf diesem Gerät, bis Konten kommen (M9, F-81);
 *   an eine Karte gebunden bucht er je Teilnehmer einen Eintrag mit Person (M10).
 * - Eigene Regeln (M7/M8): „Nach X Minuten Fokus ohne Pause → Hinweis“ und „Nach jeder n-ten Phase → lange Pause“,
 *   je Regel ein/aus (rulesOff `timer:<id>`), für Fokus, gemeinsam oder beide. Sie liegen im Stand (Workspace.timerRules)
 *   und gelten für das eigene Profil auf diesem Gerät.
 * Stand der laufenden Timer liegt wie seit V186 auf dem Gerät (localStorage), nicht in der Datei (M11: überstehen
 * Neuladen mit ihrer Startzeit).
 */
import { SYNC_ROOM } from './syncRoom';
import * as FT from './focusTimer';
import type { Note, TimerRule, Workspace } from './types';

/** S10 (V214): Countdown von außen starten (z. B. „Daily starten“ im Backlog) – detail { name, min }. */
export const TIMER_COUNT_EVENT = 'es-timer-count';
export const MAX_TIMERS = 5;
/** M6: so viele Minuten vor dem Ende kommt „Noch 5 min“ (nur bei Countdowns, die länger laufen). */
export const WARN_MIN = 5;
export const MAX_PEOPLE = 12;

export interface CountTimer extends FT.Run {
  id: string;
  kind: 'count';
  name: string;
  /** „Noch 5 min“ schon gemeldet. */
  warned?: true;
}

export interface TeamTimer extends FT.FocusTimer {
  id: string;
  kind: 'team';
  name: string;
  /** Teilnehmer (Person-Ids aus dem Cockpit „Personen“). */
  people: string[];
}

export type ExtraTimer = CountTimer | TeamTimer;

/** M5: fertige Vorschläge – Minuten; Namen in TIMERS_TEXT.presets. */
export const PRESETS = [
  { id: 'meet', min: 15 },
  { id: 'short', min: 5 },
  { id: 'lunch', min: 30 },
  { id: 'egg', min: 7 },
] as const;
export type PresetId = (typeof PRESETS)[number]['id'];

/** Wie viele Timer laufen insgesamt (Fokus + weitere)? */
export const countAll = (focus: unknown, more: readonly ExtraTimer[]) => (focus ? 1 : 0) + more.length;
export const canAdd = (focus: unknown, more: readonly ExtraTimer[]) => countAll(focus, more) < MAX_TIMERS;

const cleanName = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 40);

export function newCount(id: string, name: string, min: number, now: number): CountTimer {
  const m = Math.min(600, Math.max(1, Math.round(min) || 1));
  return { id, kind: 'count', name: cleanName(name) || `${m} min`, start: now, length: m * FT.MIN, held: 0 };
}

/** Countdown-Schritt: „Noch 5 min“ einmal, am Ende „Fertig“ (Timer fällt weg). */
export function countTick(c: CountTimer, now: number): { c?: CountTimer; event?: 'warn' | 'done' } {
  if (c.heldAt !== undefined) return { c };
  const rest = FT.remaining(c, now);
  if (rest <= 0) return { event: 'done' };
  if (!c.warned && c.length > WARN_MIN * FT.MIN && rest <= WARN_MIN * FT.MIN) return { c: { ...c, warned: true }, event: 'warn' };
  return { c };
}

export function newTeam(id: string, name: string, people: readonly string[], now: number, cfg: FT.FocusCfg, note?: string): TeamTimer {
  return { ...FT.startFocus(undefined, now, cfg, note), id, kind: 'team', name: cleanName(name), people: [...new Set(people)].slice(0, MAX_PEOPLE) };
}

/** Ergebnis eines Fokus-Schritts wieder zum gemeinsamen Timer machen (Id, Name, Teilnehmer bleiben). */
export interface TeamStep extends Omit<FT.Step, 't'> {
  t?: TeamTimer;
}
const keep = (base: TeamTimer, step: FT.Step): TeamStep => ({ ...step, t: step.t ? { ...step.t, id: base.id, kind: 'team', name: base.name, people: base.people } : undefined });

/** Uhr-Schritt: wie der Fokus-Timer; am Ende der Pause beginnt die nächste gemeinsame Fokus-Phase von selbst. */
export function teamTick(t: TeamTimer, now: number, cfg: FT.FocusCfg, marks: readonly number[]): TeamStep {
  const step = FT.tick(t, now, cfg, marks);
  if (step.event === 'pauseEnd') return { t: { ...FT.startFocus(t, now, cfg, t.note), id: t.id, kind: 'team', name: t.name, people: t.people }, event: 'pauseEnd' };
  return keep(t, step);
}
export const teamToPause = (t: TeamTimer, now: number, cfg: FT.FocusCfg) => keep(t, FT.toPause(FT.resume(t, now), now, cfg));
export const teamStop = (t: TeamTimer, now: number): TeamStep => ({ ...FT.stop(t, now), t: undefined });
export const teamSkip = (t: TeamTimer, now: number, cfg: FT.FocusCfg): TeamTimer => ({ ...FT.startFocus(t, now, cfg, t.note), id: t.id, kind: 'team', name: t.name, people: t.people });

/** M10: gebuchte Minuten je Teilnehmer als Eintrag mit Person (eigene Person ohne Kennung wie bisher). */
export function bookTeam(ws: Workspace, noteId: string, min: number, people: readonly string[], now: number, me?: string): Workspace {
  const notes = ws.notes ?? [];
  const i = notes.findIndex((n) => n.id === noteId);
  if (i < 0 || !(min > 0) || !people.length) return ws;
  let n: Note | null = notes[i];
  for (const p of people) n = n && FT.bookNote(n, min, now, 'timer', p === me ? undefined : p);
  if (!n) return ws;
  const next = notes.slice();
  next[i] = { ...n, changed: now };
  return { ...ws, notes: next };
}

/** Rückgängig: je Teilnehmer den letzten passenden Eintrag entfernen. */
export function unbookTeam(ws: Workspace, noteId: string, min: number, people: readonly string[], me?: string): Workspace {
  const notes = ws.notes ?? [];
  const i = notes.findIndex((n) => n.id === noteId);
  const n = notes[i];
  if (!n?.timeLog?.length) return ws;
  let log = n.timeLog;
  for (const p of people) {
    const who = p === me ? undefined : p;
    const j = log.map((e) => e.src === 'timer' && e.min === min && e.person === who).lastIndexOf(true);
    if (j >= 0) log = log.filter((_, k) => k !== j);
  }
  if (log === n.timeLog) return ws;
  const h = FT.sumHours(log);
  const effort = { ...n.effort };
  if (h) effort.actual = h;
  else delete effort.actual;
  const out: Note = { ...n, timeLog: log, effort };
  if (!log.length) delete out.timeLog;
  if (!Object.keys(effort).length) delete out.effort;
  const next = notes.slice();
  next[i] = out;
  return { ...ws, notes: next };
}

/** Weitere Timer säubern (Laden vom Gerät): höchstens MAX_TIMERS − 1, Unsinn fällt weg. */
export function cleanMore(v: unknown): ExtraTimer[] {
  if (!Array.isArray(v)) return [];
  const out: ExtraTimer[] = [];
  const ids = new Set<string>();
  for (const x of v) {
    if (!x || typeof x !== 'object') continue;
    const o = x as Record<string, unknown>;
    if (typeof o.id !== 'string' || !o.id || ids.has(o.id)) continue;
    const name = typeof o.name === 'string' ? cleanName(o.name) : '';
    if (o.kind === 'count') {
      const num = (y: unknown) => (typeof y === 'number' && Number.isFinite(y) && y >= 0 ? y : null);
      const start = num(o.start);
      const length = num(o.length);
      if (start === null || !length) continue;
      const heldAt = num(o.heldAt);
      out.push({ id: o.id, kind: 'count', name: name || `${Math.round(length / FT.MIN)} min`, start, length, held: num(o.held) ?? 0, ...(heldAt !== null ? { heldAt } : {}), ...(o.warned === true ? { warned: true as const } : {}) });
    } else if (o.kind === 'team') {
      const t = FT.cleanTimer(o);
      const people = Array.isArray(o.people) ? [...new Set(o.people.filter((p): p is string => typeof p === 'string' && !!p))].slice(0, MAX_PEOPLE) : [];
      if (!t || !people.length) continue;
      out.push({ ...t, id: o.id, kind: 'team', name, people });
    } else continue;
    ids.add(o.id);
  }
  return out.slice(0, MAX_TIMERS - 1);
}

// ------------------------------------------------------------------ eigene Regeln (M7, M8)

export const timerRuleId = (id: string) => `timer:${id}`;
export const MAX_RULES = 20;
/** Grenzen: Hinweis nach 10–600 min, lange Pause nach jeder 2.–10. Phase. */
export const RULE_RANGE = { streak: [10, 600], every: [2, 10] } as const;
const clampN = (kind: TimerRule['kind'], n: unknown) => {
  const [lo, hi] = RULE_RANGE[kind];
  const v = typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : kind === 'streak' ? 60 : 3;
  return Math.min(hi, Math.max(lo, v));
};

export function cleanTimerRules(v: unknown): TimerRule[] {
  if (!Array.isArray(v)) return [];
  const out: TimerRule[] = [];
  for (const x of v) {
    if (!x || typeof x !== 'object') continue;
    const o = x as Record<string, unknown>;
    if (typeof o.id !== 'string' || !o.id || out.some((r) => r.id === o.id)) continue;
    if (o.kind !== 'streak' && o.kind !== 'every') continue;
    out.push({ id: o.id, kind: o.kind, n: clampN(o.kind, o.n), ...(o.for === 'focus' || o.for === 'team' ? { for: o.for } : {}) });
  }
  return out.slice(0, MAX_RULES * SYNC_ROOM);
}

export function addTimerRule(ws: Workspace, r: TimerRule): Workspace {
  const list = ws.timerRules ?? [];
  if (list.length >= MAX_RULES || list.some((x) => x.id === r.id)) return ws;
  return { ...ws, timerRules: [...list, { ...r, n: clampN(r.kind, r.n) }] };
}

export function changeTimerRule(ws: Workspace, id: string, patch: Partial<Omit<TimerRule, 'id'>>): Workspace {
  const list = ws.timerRules ?? [];
  if (!list.some((r) => r.id === id)) return ws;
  return {
    ...ws,
    timerRules: list.map((r) => {
      if (r.id !== id) return r;
      const kind = patch.kind ?? r.kind;
      const next: TimerRule = { id, kind, n: clampN(kind, patch.n ?? r.n) };
      const f = 'for' in patch ? patch.for : r.for;
      return f ? { ...next, for: f } : next;
    }),
  };
}

/** Regel aus der Liste nehmen; gibt sie und ihre Stelle für „Rückgängig“ mit. */
export function dropTimerRule(ws: Workspace, id: string): { ws: Workspace; rule?: TimerRule; at?: number } {
  const list = ws.timerRules ?? [];
  const at = list.findIndex((r) => r.id === id);
  if (at < 0) return { ws };
  const rest = list.filter((_, i) => i !== at);
  const { timerRules: _t, ...base } = ws;
  return { ws: rest.length ? { ...base, timerRules: rest } : base, rule: list[at], at };
}

export function putTimerRule(ws: Workspace, r: TimerRule, at: number): Workspace {
  const list = (ws.timerRules ?? []).filter((x) => x.id !== r.id);
  const next = list.slice();
  next.splice(Math.max(0, Math.min(at, next.length)), 0, r);
  return { ...ws, timerRules: next };
}

const applies = (r: TimerRule, kind: 'focus' | 'team') => !r.for || r.for === kind;

/** Eingeschaltete eigene Regeln für eine Timer-Art (`on` = ruleOn aus rules.ts, hier übergeben gegen Kreisbezug). */
export const activeRules = (ws: Workspace, kind: 'focus' | 'team', on: (id: string) => boolean) => (ws.timerRules ?? []).filter((r) => applies(r, kind) && on(timerRuleId(r.id)));

/** Schwellen für den Pausenhinweis: eingebaute 90 (wenn an) und alle eigenen „streak“-Regeln. */
export function breakMarks(ws: Workspace, kind: 'focus' | 'team', on: (id: string) => boolean): number[] {
  const marks = activeRules(ws, kind, on)
    .filter((r) => r.kind === 'streak')
    .map((r) => r.n);
  if (on('pause')) marks.push(FT.BREAK_AFTER);
  return [...new Set(marks)].sort((a, b) => a - b);
}

/** Dauer-Einstellung mit der ersten eingeschalteten „every“-Regel (lange Pause nach jeder n-ten Phase). */
export function cfgFor(ws: Workspace, kind: 'focus' | 'team', cfg: FT.FocusCfg, on: (id: string) => boolean): FT.FocusCfg {
  const r = activeRules(ws, kind, on).find((x) => x.kind === 'every');
  return r ? { ...cfg, every: r.n } : cfg;
}
