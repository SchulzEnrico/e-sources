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

// ---------------------------------------------------------------- V322 (F-276 Abschnitt 5, Doc V320 F11, B9 Pull)

/** Tagesboards eines Sheets (alle Tage), älteste zuerst. */
export const dayBoardsOf = (ws: Workspace, sheetId: string): NoteView[] =>
  No.viewsOf(ws)
    .filter((v) => v.kind === 'kanban' && v.dayOf?.sheet === sheetId)
    .sort((a, b) => (a.dayOf!.date < b.dayOf!.date ? -1 : a.dayOf!.date > b.dayOf!.date ? 1 : 0));

/** Unerledigt (offen, wartend, in Arbeit oder in Prüfung) und keine Unter-Notiz. */
const undone = (ws: Workspace, id: string): boolean => {
  const n = No.noteById(ws, id);
  return !!n && !n.parent && !No.isFinished(n.state);
};

/** Karten eines Boards in Spalten-Reihenfolge (ohne archivierte Spalten). */
const cardsOf = (v: NoteView): string[] => (v.cols ?? []).flatMap((c) => c.ids);

/** Plan-Tag einer Aufgabe bei Pull („spätestens“-Termin, der Plan merkt sich den Tag). */
const pullDay = (v: NoteView | undefined, id: string): string | undefined => (v?.plan?.mode === 'pull' ? v.plan.tasks[id] : undefined);

/**
 * Vorrat eines Tages für das Tagesboard:
 *  - `carry`: Unerledigtes von früheren Tagesboards dieses Sheets – wandert ins neue Board (F11),
 *  - `fresh`: offene Aufgaben, die an dem Tag fällig sind bzw. bei Pull an dem Tag im Plan stehen – bei Pull in der
 *    Reihenfolge des Plans (B5), sonst in der Reihenfolge des Sheets.
 */
export function dayStock(ws: Workspace, sheetId: string, day: string): { carry: { id: string; from: string }[]; fresh: string[] } {
  const src = No.viewById(ws, sheetId);
  if (!src) return { carry: [], fresh: [] };
  const seen = new Set<string>();
  const carry: { id: string; from: string }[] = [];
  for (const b of dayBoardsOf(ws, sheetId)) {
    if (b.dayOf!.date >= day) continue;
    for (const id of cardsOf(b)) if (!seen.has(id) && undone(ws, id)) (seen.add(id), carry.push({ id, from: b.id }));
  }
  let fresh = openTasks(ws, sheetId).filter((id) => !seen.has(id) && (No.noteById(ws, id)?.due === day || pullDay(src, id) === day));
  if (src.plan?.mode === 'pull') {
    const order = Object.keys(src.plan.tasks);
    const at = (id: string) => (order.indexOf(id) < 0 ? order.length : order.indexOf(id));
    fresh = [...fresh].sort((x, y) => at(x) - at(y));
  }
  return { carry, fresh };
}

/** Sheets, für die heute noch ein Tagesboard fehlt (nur wenn es für den Tag einen Vorrat gibt). */
export function dueDayBoards(ws: Workspace, now = Date.now()): string[] {
  if (new Date(now).getHours() < DAY_START_HOUR) return [];
  const day = localDay(now);
  return No.viewsOf(ws)
    .filter((v) => {
      if (!v.dayBoards || dayBoardOf(ws, v.id, day)) return false;
      const st = dayStock(ws, v.id, day);
      return st.carry.length > 0 || st.fresh.length > 0;
    })
    .map((v) => v.id);
}

/** So viele Tage bleibt ein leeres altes Tagesboard stehen (F11). */
export const DAY_BOARD_KEEP = 7;

/** Alte Tagesboards (älter als 7 Tage), auf denen nichts Unerledigtes mehr liegt. */
export function staleDayBoards(ws: Workspace, today: string): NoteView[] {
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - DAY_BOARD_KEEP);
  const edge = d.toISOString().slice(0, 10);
  return No.viewsOf(ws).filter((v) => v.kind === 'kanban' && !!v.dayOf && v.dayOf.date <= edge && !cardsOf(v).some((id) => undone(ws, id)));
}

/** Leere alte Tagesboards archivieren: aus dem Pad nehmen und entfernen – die Aufgaben bleiben im Sheet (F11). */
export function archiveDayBoards(ws: Workspace, today: string): { ws: Workspace; names: string[] } {
  let out = ws;
  const names: string[] = [];
  for (const v of staleDayBoards(ws, today)) {
    const pad = Pa.padWith(out, v.id);
    if (pad) out = Pa.closeSheet(out, pad.id, v.id);
    if (No.viewById(out, v.id)) out = No.deleteView(out, v.id)?.ws ?? out;
    names.push(v.name);
  }
  return { ws: out, names };
}

/** Rückgängig für „Nächste holen“. */
export interface PullUndo {
  board: string;
  note: string;
  due?: string;
  sheet: string;
  plan?: NoteView['plan'];
}

/**
 * „Nächste holen“ (B9): die nächste offene Aufgabe des Sheets, die noch auf keinem Tagesboard liegt, ins Tagesboard
 * holen – in der Reihenfolge des Plans (Plan-Tag, dann Plan-Reihenfolge), ohne Plan nach Termin und Sheet. Ohne Pull
 * wird ihr Termin heute; der Plan merkt sich den neuen Tag, damit er sie nicht als „von Hand gesetzt“ zählt.
 */
export function pullNext(ws: Workspace, boardId: string, act: No.Act = {}): { ws: Workspace; id: string; undo: PullUndo } | null {
  const b = No.viewById(ws, boardId);
  const sheet = b?.dayOf?.sheet;
  const src = sheet ? No.viewById(ws, sheet) : undefined;
  if (!b || !src || !b.dayOf) return null;
  const day = b.dayOf.date;
  const onBoards = new Set(dayBoardsOf(ws, src.id).flatMap((v) => cardsOf(v)));
  const order = Object.keys(src.plan?.tasks ?? {});
  const list = openTasks(ws, src.id).filter((id) => !onBoards.has(id));
  if (!list.length) return null;
  const key = (id: string) => src.plan?.tasks[id] ?? No.noteById(ws, id)?.due ?? '9999-12-31';
  const pos = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length + list.indexOf(id));
  const id = [...list].sort((x, y) => (key(x) < key(y) ? -1 : key(x) > key(y) ? 1 : pos(x) - pos(y)))[0];
  const n = No.noteById(ws, id)!;
  const col = (b.cols ?? []).find((c) => Sh.colStateOf(c) === 'open') ?? b.cols?.[0];
  if (!col) return null;
  const undo: PullUndo = { board: b.id, note: id, sheet: src.id, ...(n.due ? { due: n.due } : {}), ...(src.plan ? { plan: src.plan } : {}) };
  const r = Sh.moveCard(ws, b.id, id, col.id, undefined, { ...act, also: true });
  if (!r.ok) return null;
  let out = r.ws;
  const pull = src.plan?.mode === 'pull';
  if (!pull && n.due !== day) out = No.updateNote(out, id, { due: day }, act);
  if (src.plan) {
    const plan = { ...src.plan, tasks: { ...src.plan.tasks, [id]: day }, base: { ...(src.plan.base ?? {}), [id]: day } };
    out = { ...out, noteViews: No.viewsOf(out).map((v) => (v.id === src.id ? { ...v, plan } : v)) };
  }
  return { ws: out, id, undo };
}

/** „Nächste holen“ zurücknehmen: Karte vom Board, Termin und Plan wie vorher. */
export function undoPull(ws: Workspace, u: PullUndo, act: No.Act = {}): Workspace {
  let out = No.removeFromView(ws, u.note, u.board, act);
  const n = No.noteById(out, u.note);
  if (n && n.due !== u.due) out = No.updateNote(out, u.note, { due: u.due }, act);
  out = { ...out, noteViews: No.viewsOf(out).map((v) => (v.id === u.sheet ? (u.plan ? { ...v, plan: u.plan } : v) : v)) };
  return out;
}

/**
 * Tagesboard anlegen: Kanban mit den heute fälligen offenen Aufgaben des Sheets in der ersten Spalte (Reihenfolge des
 * Sheets), als Reiter neben dem Sheet (im selben Pad, sonst ohne Pad – erreichbar im Task Desk).
 */
export function makeDayBoard(ws: Workspace, sheetId: string, day: string, act: No.Act & { id?: string; makeId?: () => string } = {}): { ws: Workspace; id: string; count: number } | null {
  const src = No.viewById(ws, sheetId);
  if (!src || dayBoardOf(ws, sheetId, day)) return null;
  // V322 (F11, B9): Unerledigtes von früheren Boards wandert mit (in seiner Spalte), dann der Vorrat des Tages
  const { carry, fresh: ids } = dayStock(ws, sheetId, day);
  if (!ids.length && !carry.length) return null;
  const c = No.createView(ws, 'kanban', dayBoardName(src.name, day), { id: act.id, makeId: act.makeId });
  let out: Workspace = { ...c.ws, noteViews: No.viewsOf(c.ws).map((v) => (v.id === c.id ? { ...v, dayOf: { sheet: sheetId, date: day } } : v)) };
  const col = No.viewById(out, c.id)?.cols?.[0]?.id;
  if (!col) return null;
  let count = 0;
  for (const k of carry) {
    const r = Sh.moveToSheet(out, k.id, k.from, c.id, act);
    if (r.ok) (out = r.ws), count++;
  }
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

/** Alle fälligen Tagesboards von heute anlegen (V322: und leere Boards, die älter als 7 Tage sind, archivieren). */
export function ensureDayBoards(ws: Workspace, now = Date.now(), act: No.Act = {}): Workspace {
  let out = ws;
  for (const id of dueDayBoards(ws, now)) out = makeDayBoard(out, id, localDay(now), act)?.ws ?? out;
  return archiveDayBoards(out, localDay(now)).ws;
}
