/**
 * V189 (F-248, Doc „V188 – Word und Excel im Portal“, W15–W18): Task Desk – der Bereich „Aufgaben“.
 * Zu Hause sind hier alle Aufgaben-Sheets (To-do-Listen, Kanban-Boards, Eisenhower-Matrix, später Scrum); jedes bleibt
 * zugleich aus allen anderen Bereichen abrufbar (Pad-Reiter, Portal-Tab, Projekt, Suche) – dasselbe Sheet, kein Duplikat.
 * Oben steht die Leiste „Alle Aufgaben“ über alle Boards und Listen: überfällig und heute fällig.
 * Reine Funktionen (mit Test); die Oberfläche steht in `components/TaskDesk.tsx`.
 */
import type { Note, NoteView, NoteViewKind, Workspace } from './types';
import { dayOf, idsIn, notesOf, titleOf, viewsOf } from './notes';
import { inArea, padsOn } from './pads';

/** Arten, die im Task Desk zu Hause sind (W17). Notizblock (`block`) gehört zum Notes & Docs Desk. */
export const TASK_KINDS: readonly NoteViewKind[] = ['todo', 'kanban', 'eisenhower'];

/** V190 (Doc V190, E2): die Priorisierung der Projektaufgaben (Matrix mit Besitzer „Projekt“) gehört ins Projekt, nicht hierher. */
export const isTaskSheet = (v: Pick<NoteView, 'kind' | 'owner'>): boolean => TASK_KINDS.includes(v.kind) && !(v.kind === 'eisenhower' && v.owner?.kind === 'project');

/** Erledigt bzw. archiviert zählt nicht mehr als offen. */
export const isOpenTask = (n: Pick<Note, 'state'>): boolean => n.state !== 'done' && n.state !== 'archived';

/** Karten eines Sheets ohne archivierte Kanban-Spalten. */
const liveIds = (v: NoteView): string[] => (v.kind === 'kanban' ? (v.cols ?? []).flatMap((c) => c.ids) : idsIn(v));

/** Projekt eines Sheets (Besitzer oder Bereich „Projekt“), sonst `undefined`. */
export function sheetProject(v: NoteView): string | undefined {
  if (v.owner?.kind === 'project') return v.owner.id;
  if (v.range?.kind === 'project') return v.range.id;
  return undefined;
}

export interface TaskSheetInfo {
  view: NoteView;
  /** offene Karten bzw. Einträge */
  open: number;
  /** erledigte */
  done: number;
  /** davon heute fällig bzw. überfällig (nur offene) */
  today: number;
  overdue: number;
  project?: string;
}

/** Alle Aufgaben-Sheets mit Zahlen; Sheets mit Stern zuerst, dann nach Art (To-do, Kanban, Eisenhower) und Name. */
export function taskSheets(ws: Workspace, today: string = dayOf()): TaskSheetInfo[] {
  const byId = new Map(notesOf(ws).map((n) => [n.id, n]));
  const rank = (k: NoteViewKind) => TASK_KINDS.indexOf(k);
  return viewsOf(ws)
    .filter(isTaskSheet)
    .map((view) => {
      const notes = liveIds(view).map((id) => byId.get(id)).filter((n): n is Note => !!n);
      const open = notes.filter(isOpenTask);
      const project = sheetProject(view);
      return {
        view,
        open: open.length,
        done: notes.length - open.length,
        today: open.filter((n) => n.due === today).length,
        overdue: open.filter((n) => !!n.due && n.due < today).length,
        ...(project ? { project } : {}),
      };
    })
    .sort((a, b) => Number(!!b.view.star) - Number(!!a.view.star) || rank(a.view.kind) - rank(b.view.kind) || a.view.name.localeCompare(b.view.name, 'de'));
}

export interface DueTask {
  note: Note;
  title: string;
  /** erstes Aufgaben-Sheet, in dem die Karte liegt */
  sheet: NoteView;
  due: string;
  late: boolean;
}

/**
 * Leiste „Alle Aufgaben“ (W17): offene Karten aus allen Aufgaben-Sheets, die heute fällig oder überfällig sind –
 * jede nur einmal (auch wenn sie in mehreren Sheets liegt), überfällige zuerst und die älteste vorn.
 */
export function dueTasks(ws: Workspace, today: string = dayOf()): { overdue: DueTask[]; today: DueTask[] } {
  const home = new Map<string, NoteView>();
  for (const v of viewsOf(ws).filter(isTaskSheet)) for (const id of liveIds(v)) if (!home.has(id)) home.set(id, v);
  // V272 (F-267, allgemeine Regel): was ein Fälligkeitsdatum hat, ist eine Aufgabe – auch im Notizblock oder in einer
  // Liste. Heimat ist dann das erste andere Sheet, in dem die Notiz liegt (Aufgaben-Sheets gehen vor).
  for (const v of viewsOf(ws)) if (!isTaskSheet(v)) for (const id of liveIds(v)) if (!home.has(id)) home.set(id, v);
  const out: DueTask[] = [];
  for (const n of notesOf(ws)) {
    const sheet = home.get(n.id);
    if (!sheet || !n.due || n.due > today || !isOpenTask(n)) continue;
    out.push({ note: n, title: titleOf(n), sheet, due: n.due, late: n.due < today });
  }
  // V272: am selben Tag zuerst wichtig und dringend, dann wichtig, dann dringend (wie die Eisenhower-Matrix)
  const weight = (n: Note) => (n.important ? 2 : 0) + (n.urgent ? 1 : 0);
  out.sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : weight(b.note) - weight(a.note) || a.title.localeCompare(b.title, 'de')));
  return { overdue: out.filter((t) => t.late), today: out.filter((t) => !t.late) };
}

/**
 * V272 (F-267, Regel „sichtbar dort, wo man gerade ist“): Eine Aufgabe, die im Task Desk geöffnet wird, deren Sheet
 * aber in keinem hier sichtbaren Pad liegt (z. B. Notizblock im Notes & Docs Desk), öffnet als Kartenfenster über dem
 * Task Desk – nichts wird umgehängt. Liefert das Sheet für das Kartenfenster (Aufgaben-Sheets zuerst) oder `undefined`,
 * wenn sie schon hier sichtbar ist bzw. in keinem Sheet liegt.
 */
export function taskCardSheet(ws: Workspace, desk: string, noteId: string): NoteView | undefined {
  const views = viewsOf(ws).filter((v) => idsIn(v).includes(noteId));
  if (!views.length) return undefined;
  const here = padsOn(ws, desk).filter((p) => inArea(p, 'tasks'));
  if (here.some((p) => p.sheets.some((s) => views.some((v) => v.id === s)))) return undefined;
  return views.find(isTaskSheet) ?? views[0];
}
