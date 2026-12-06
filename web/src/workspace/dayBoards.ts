/**
 * V320 (Enrico 06.12.2026 „Setze mir Termine in die Aufgaben der Prüfliste … täglich gleich viele … nächsten Sonntag
 * fertig … täglich morgens in ein Kanban-Board für den jeweiligen Tag“) – allgemein für jedes Aufgaben-Sheet:
 *  - `spreadDue`: offene Aufgaben eines Sheets in ihrer Reihenfolge gleichmäßig auf die Tage von–bis verteilen
 *    (Rest auf die ersten Tage, also höchstens ein Unterschied von 1).
 *  - Tagesboard: ist es am Sheet eingeschaltet (`dayBoards`), legt E-Sources jeden Morgen (beim ersten Öffnen ab 5 Uhr)
 *    ein Kanban-Board „<Sheet> · Mo 07.12.“ an – mit den offenen Aufgaben, die an diesem Tag fällig sind. Die Aufgaben
 *    bleiben im Sheet (Kommentare, Briefkasten, Nummern bleiben); das Tagesboard ist ihr Ablauf: dort erledigt = im
 *    Sheet abgehakt.
 */
import type { NoteView, Workspace } from './types';
import * as No from './notes';
import * as Sh from './sheets';
import * as Pa from './pads';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

/** Tage von–bis (je einschließlich) als JJJJ-MM-TT; höchstens 366. */
export function daysBetween(from: string, to: string): string[] {
  if (!ISO.test(from) || !ISO.test(to) || to < from) return [];
  const out: string[] = [];
  const d = new Date(`${from}T12:00:00Z`);
  while (out.length < 366) {
    const s = d.toISOString().slice(0, 10);
    out.push(s);
    if (s >= to) break;
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

/** Wie viele je Tag: gleich viele, der Rest auf die ersten Tage. */
export function shares(count: number, days: number): number[] {
  if (days <= 0) return [];
  const base = Math.floor(count / days);
  const rest = count % days;
  return Array.from({ length: days }, (_, i) => base + (i < rest ? 1 : 0));
}

/** Offene Aufgaben eines Sheets in seiner Reihenfolge (ohne Unterpunkte). */
export function openTasks(ws: Workspace, sheetId: string): string[] {
  const v = No.viewById(ws, sheetId);
  if (!v) return [];
  return No.idsIn(v).filter((id) => {
    const n = No.noteById(ws, id);
    return !!n && !n.parent && !No.isFinished(n.state) && n.state !== 'review';
  });
}

/** Offene Aufgaben gleichmäßig auf die Tage verteilen (setzt „fällig am“, vorhandene Termine werden ersetzt). */
export function spreadDue(ws: Workspace, sheetId: string, from: string, to: string, act: No.Act = {}): { ws: Workspace; count: number; perDay: number[]; days: string[] } {
  const days = daysBetween(from, to);
  const ids = openTasks(ws, sheetId);
  if (!days.length || !ids.length) return { ws, count: 0, perDay: [], days };
  const per = shares(ids.length, days.length);
  let out = ws;
  let i = 0;
  per.forEach((k, d) => {
    for (let j = 0; j < k; j++, i++) out = No.updateNote(out, ids[i], { due: days[d] }, act);
  });
  return { ws: out, count: ids.length, perDay: per, days };
}

/** Name des Tagesboards, z. B. „Prüfliste Testphase · Mo 07.12.“ */
export function dayBoardName(sheetName: string, day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  return `${sheetName} · ${WD[d.getUTCDay()]} ${day.slice(8, 10)}.${day.slice(5, 7)}.`.slice(0, 80);
}

/** Tagesboard für `day` zu einem Sheet (falls schon angelegt). */
export const dayBoardOf = (ws: Workspace, sheetId: string, day: string): NoteView | undefined =>
  No.viewsOf(ws).find((v) => v.kind === 'kanban' && v.dayOf?.sheet === sheetId && v.dayOf.date === day);

/** Tagesboard ein- oder ausschalten. */
export function setDayBoards(ws: Workspace, sheetId: string, on: boolean): Workspace {
  if (!No.viewById(ws, sheetId)) return ws;
  return {
    ...ws,
    noteViews: No.viewsOf(ws).map((v) => {
      if (v.id !== sheetId) return v;
      const { dayBoards: _d, ...rest } = v;
      void _d;
      return on ? { ...rest, dayBoards: true as const } : rest;
    }),
  };
}

/** Lokales Datum JJJJ-MM-TT. */
export const localDay = (now: number): string => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Ab wann am Tag das Board kommt („morgens“). */
export const DAY_START_HOUR = 5;

/** Sheets, für die heute noch ein Tagesboard fehlt (nur wenn an diesem Tag Aufgaben fällig sind). */
export function dueDayBoards(ws: Workspace, now = Date.now()): string[] {
  if (new Date(now).getHours() < DAY_START_HOUR) return [];
  const day = localDay(now);
  return No.viewsOf(ws)
    .filter((v) => v.dayBoards && !dayBoardOf(ws, v.id, day) && openTasks(ws, v.id).some((id) => No.noteById(ws, id)?.due === day))
    .map((v) => v.id);
}

/**
 * Tagesboard anlegen: Kanban mit den heute fälligen offenen Aufgaben des Sheets in der ersten Spalte (Reihenfolge des
 * Sheets), als Reiter neben dem Sheet (im selben Pad, sonst ohne Pad – erreichbar im Task Desk).
 */
export function makeDayBoard(ws: Workspace, sheetId: string, day: string, act: No.Act & { id?: string; makeId?: () => string } = {}): { ws: Workspace; id: string; count: number } | null {
  const src = No.viewById(ws, sheetId);
  if (!src || dayBoardOf(ws, sheetId, day)) return null;
  const ids = openTasks(ws, sheetId).filter((id) => No.noteById(ws, id)?.due === day);
  if (!ids.length) return null;
  const c = No.createView(ws, 'kanban', dayBoardName(src.name, day), { id: act.id, makeId: act.makeId });
  let out: Workspace = { ...c.ws, noteViews: No.viewsOf(c.ws).map((v) => (v.id === c.id ? { ...v, dayOf: { sheet: sheetId, date: day } } : v)) };
  const col = No.viewById(out, c.id)?.cols?.[0]?.id;
  if (!col) return null;
  let count = 0;
  for (const id of ids) {
    const r = Sh.moveCard(out, c.id, id, col, undefined, { ...act, also: true });
    if (r.ok) (out = r.ws), count++;
  }
  const pad = Pa.padWith(out, sheetId);
  if (pad) {
    const r = Pa.addSheet(out, pad.id, c.id, pad.sheets.indexOf(sheetId) + 1);
    if (r.ok) out = r.ws;
  }
  return { ws: out, id: c.id, count };
}

/** Alle fälligen Tagesboards von heute anlegen. */
export function ensureDayBoards(ws: Workspace, now = Date.now(), act: No.Act = {}): Workspace {
  let out = ws;
  for (const id of dueDayBoards(ws, now)) out = makeDayBoard(out, id, localDay(now), act)?.ws ?? out;
  return out;
}
