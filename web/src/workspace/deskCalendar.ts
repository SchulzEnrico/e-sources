/**
 * V223 (Doc „Uhr mit Klapp-Anzeige, Timer und Kalender in der Kopfleiste“, Option B mit K2, U1–U11):
 * Kalender hinter der Uhr in der Kopfleiste – zeigt alles, was E-Sources schon an Terminen kennt, ohne neues Datenmodell:
 * Aufgaben mit „fällig“ (ohne Projekt), Vorgänge und Meilensteine aus Projekten, Projektstart und -ende,
 * Erinnerungen (mit Wiederholung), Feiertage und freie Tage des gemeinsamen Arbeitskalenders, Stechuhr-Tage („ich“).
 *
 * Reine Logik: `calendarItems` liefert die Einträge je Tag (JJJJ-MM-TT) für einen Zeitraum, gefiltert nach Art.
 * Das Raster (Monat/Woche, KW) kommt aus kanbanViews.ts – derselbe Aufbau wie die Kalender-Ansicht am Board.
 */
import { REST_TEXT as R } from './terms';
import type { Note, NoteRemind, Workspace } from './types';
import * as Cal from './calendar';
import { shownNote } from './notes';
import { dueSeries, isRepeat } from './repeat';
import { projectsOf } from './projects';
import { presence } from './timeSheet';
import { isoDay, monthDays, weekDays } from './kanbanViews';

export type CalKind = 'task' | 'project' | 'remind' | 'holiday' | 'clock';
export const CAL_KINDS: readonly CalKind[] = ['task', 'project', 'remind', 'holiday', 'clock'];

export interface CalItem {
  kind: CalKind;
  day: string;
  /** HH:MM; fehlt = ganztägig */
  time?: string;
  title: string;
  /** Notiz (Aufgabe, Vorgang, Erinnerung) */
  note?: string;
  /** Projekt (Vorgang, Projektstart/-ende) */
  project?: string;
  /** erledigt (Aufgabe/Vorgang) */
  done?: boolean;
  /** V290 (F-271): späterer Termin einer wiederkehrenden Aufgabe – noch nicht fällig, dieselbe Notiz */
  again?: boolean;
  /** Meilenstein (Dauer 0) */
  milestone?: boolean;
  /** Projektstart/-ende */
  edge?: 'start' | 'end';
  /** Stechuhr: Minuten anwesend */
  work?: number;
  /** freier Tag statt gesetzlicher Feiertag */
  free?: boolean;
}

export type CalView = 'month' | 'week';
export const parseCalView = (v: unknown): CalView => (v === 'week' ? 'week' : 'month');

/** Tage des Rasters: ganze Wochen des Monats bzw. die sieben Tage der Woche. */
export const gridDays = (view: CalView, anchor: string): string[] => (view === 'week' ? weekDays(anchor) : monthDays(anchor));

const titleOf = (n: Note) => n.title || n.text.split('\n')[0]?.replace(/^[#\s*-]+/, '').slice(0, 80) || R.untitled;
const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const REPEAT_MAX = 400;

/** Erinnerungs-Tage im Zeitraum (Wiederholung Tag/Woche/Monat/Jahr, höchstens 400 Schritte). */
export function remindDays(at: string, repeat: NoteRemind['repeat'], from: string, to: string): { day: string; time: string }[] {
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return [];
  const time = hhmm(d);
  const out: { day: string; time: string }[] = [];
  // tägliche/wöchentliche Erinnerung seit langem: gleich an den Zeitraum springen
  let i = 0;
  if (repeat === 'day' || repeat === 'week') {
    const step = repeat === 'day' ? 1 : 7;
    const gap = Math.floor((Date.parse(from) - Date.parse(isoDay(d))) / 86400000);
    if (gap > 0) i = Math.floor(gap / step);
  }
  for (let k = 0; k < REPEAT_MAX; k++, i++) {
    const x = new Date(d);
    if (repeat === 'day') x.setDate(d.getDate() + i);
    else if (repeat === 'week') x.setDate(d.getDate() + 7 * i);
    else if (repeat === 'month') x.setMonth(d.getMonth() + i);
    else if (repeat === 'year') x.setFullYear(d.getFullYear() + i);
    else if (k > 0) break;
    const day = isoDay(x);
    if (day > to) break;
    if (day >= from) out.push({ day, time });
  }
  return out;
}

const sortKey = (x: CalItem) => `${x.kind === 'holiday' ? 0 : x.time ? 1 : 2}${x.time ?? ''}${CAL_KINDS.indexOf(x.kind)}${x.title}`;

/**
 * Alle Einträge im Zeitraum `from`–`to` (je einschließlich), je Tag sortiert: Feiertage zuerst, dann mit Uhrzeit,
 * dann ganztägig. `kinds` filtert (fehlt = alle). Archivierte Notizen und Vorlagen fehlen; Erledigtes steht mit `done`.
 */
export function calendarItems(ws: Workspace, from: string, to: string, o: { kinds?: ReadonlySet<CalKind>; now?: number } = {}): Map<string, CalItem[]> {
  const on = (k: CalKind) => !o.kinds || o.kinds.has(k);
  const out = new Map<string, CalItem[]>();
  const put = (x: CalItem) => {
    if (x.day < from || x.day > to) return;
    out.set(x.day, [...(out.get(x.day) ?? []), x]);
  };
  for (const raw of ws.notes ?? []) {
    if (raw.template || raw.state === 'archived') continue;
    const n = shownNote(raw);
    const done = n.state === 'done';
    if (n.due && (n.project ? on('project') : on('task'))) {
      const milestone = !!n.project && n.duration === 0;
      put({ kind: n.project ? 'project' : 'task', day: n.due, ...(n.dueTime ? { time: n.dueTime } : {}), title: titleOf(n), note: n.id, ...(n.project ? { project: n.project } : {}), ...(done ? { done } : {}), ...(milestone ? { milestone } : {}) });
      // V290 (F-271): eine Routine zeigt ihre nächsten Termine im Kalender – als „Wiederholung“, nicht als eigene Aufgabe
      if (isRepeat(n.repeat) && !done)
        for (const day of dueSeries(n.due, n.repeat, from, n.repeatEnd && n.repeatEnd < to ? n.repeatEnd : to))
          put({ kind: n.project ? 'project' : 'task', day, ...(n.dueTime ? { time: n.dueTime } : {}), title: titleOf(n), note: n.id, ...(n.project ? { project: n.project } : {}), again: true });
    }
    if (n.remind?.at && on('remind') && !done) for (const r of remindDays(n.remind.at, n.remind.repeat, from, to)) put({ kind: 'remind', day: r.day, time: r.time, title: titleOf(n), note: n.id });
  }
  if (on('project'))
    for (const p of projectsOf(ws)) {
      if (p.state === 'stopped') continue;
      if (p.start) put({ kind: 'project', day: p.start, title: p.name, project: p.id, edge: 'start' });
      if (p.end) put({ kind: 'project', day: p.end, title: p.name, project: p.id, edge: 'end', ...(p.state === 'done' ? { done: true } : {}) });
    }
  if (on('holiday')) {
    const c = ws.calendar;
    if (c?.region) for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) for (const h of Cal.holidays(y, c.region)) put({ kind: 'holiday', day: h.day, title: h.name });
    for (const f of c?.free ?? []) put({ kind: 'holiday', day: f.day, title: f.name || R.freeDay, free: true });
  }
  if (on('clock')) {
    const me = (ws.persons ?? []).find((p) => p.me)?.id ?? 'me';
    for (const c of ws.clock ?? []) {
      if (c.person !== me || !c.stamps.length) continue;
      const first = [...c.stamps].sort((a, b) => a.t.localeCompare(b.t))[0];
      put({ kind: 'clock', day: c.day, time: first.t, title: 'Anwesend', work: presence(c, o.now).work });
    }
  }
  for (const [k, list] of out) out.set(k, list.sort((a, b) => sortKey(a).localeCompare(sortKey(b))));
  return out;
}

/** Anzahl je Art an einem Tag (für die Punkte im Raster). */
export function kindsOfDay(list: readonly CalItem[] | undefined): CalKind[] {
  return CAL_KINDS.filter((k) => list?.some((x) => x.kind === k));
}

/** Filter aus gespeichertem Wert (fehlt oder kaputt = alle). */
export function parseKinds(v: unknown): Set<CalKind> {
  if (!Array.isArray(v)) return new Set(CAL_KINDS);
  const s = new Set(v.filter((x): x is CalKind => (CAL_KINDS as readonly string[]).includes(x as string)));
  return s.size ? s : new Set(CAL_KINDS);
}
