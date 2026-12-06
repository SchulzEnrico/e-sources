/**
 * V189 (F-248, Doc „V188 – Word und Excel im Portal“, W15–W18): Task Desk – der Bereich „Aufgaben“.
 * Zu Hause sind hier alle Aufgaben-Sheets (To-do-Listen, Kanban-Boards, Eisenhower-Matrix, später Scrum); jedes bleibt
 * zugleich aus allen anderen Bereichen abrufbar (Pad-Reiter, Portal-Tab, Projekt, Suche) – dasselbe Sheet, kein Duplikat.
 * Oben steht die Leiste „Alle Aufgaben“ über alle Boards und Listen: überfällig und heute fällig.
 * Reine Funktionen (mit Test); die Oberfläche steht in `components/TaskDesk.tsx`.
 */
import type { Note, NoteView, NoteViewKind, Workspace } from './types';
import { dayOf, idsIn, notesOf, shiftDay, titleOf, updateNote, viewsOf } from './notes';
import { fold } from './searchRank';
import { inArea, padsOn } from './pads';
import { lockOf, syncBoards, toggleDone } from './sheets';
import { projectById } from './projects';
import { isEnglish } from './lang';
import type { Act } from './notes';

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
function homes(ws: Workspace): Map<string, NoteView> {
  const home = new Map<string, NoteView>();
  // V286: Sheets mit „nicht in „Alle Aufgaben““ zählen nicht – liegt eine Karte auch in einem anderen Sheet, gilt dieses
  const views = viewsOf(ws).filter((v) => !v.notAll);
  for (const v of views.filter(isTaskSheet)) for (const id of liveIds(v)) if (!home.has(id)) home.set(id, v);
  // V272 (F-267, allgemeine Regel): was ein Fälligkeitsdatum hat, ist eine Aufgabe – auch im Notizblock oder in einer
  // Liste. Heimat ist dann das erste andere Sheet, in dem die Notiz liegt (Aufgaben-Sheets gehen vor).
  for (const v of views) if (!isTaskSheet(v)) for (const id of liveIds(v)) if (!home.has(id)) home.set(id, v);
  // V314 (Prüfpunkt 12, Enrico 14:53 „Es ist sogar diese Notiz fällig“ – allgemeine Regel „Ein Termin zählt immer“):
  // „nicht in „Alle Aufgaben““ blendet nur Karten ohne Termin aus. Wer einer Karte „fällig am“ gibt, will sie sehen –
  // sie steht auch aus einer Prüfliste unter Fällig, Demnächst und Alle offen.
  const dated = new Set(notesOf(ws).filter((n) => !!n.due).map((n) => n.id));
  for (const v of viewsOf(ws).filter((x) => x.notAll)) for (const id of liveIds(v)) if (dated.has(id) && !home.has(id)) home.set(id, v);
  // V315 (Übergabe V314 (f), Meilenstein „Termin: Stand vorgestellt“ fehlte – Regel „Ein Termin zählt immer“ zu Ende
  // gedacht): Vorgänge und Meilensteine eines Projekts liegen oft in keinem Sheet. Mit Termin stehen sie trotzdem in
  // „Alle Aufgaben“; ihre Heimat ist dann das Projekt (Zeile zeigt „Projekt: Name“). Ruhende Projekte (fertig,
  // abgebrochen, pausiert, Idee) zählen nicht.
  for (const n of notesOf(ws)) {
    if (!n.due || !n.project || home.has(n.id)) continue;
    const pv = projectHome(ws, n.project);
    if (pv) home.set(n.id, pv);
  }
  return home;
}

/** V315: Projekte, deren Vorgänge mit Termin in „Alle Aufgaben“ zählen. */
const LIVE_STATES = new Set<string | undefined>([undefined, 'planned', 'running']);
/** Kennung des Schein-Sheets „Projekt“ (Heimat von Vorgängen ohne Sheet). */
export const PROJECT_HOME = 'project:';
export const isProjectHome = (v: Pick<NoteView, 'id'>): boolean => v.id.startsWith(PROJECT_HOME);
/** V316: Läuft das Projekt (geplant oder laufend), sodass seine Vorgänge mit Termin in „Alle Aufgaben“ zählen? */
export function projectLive(ws: Workspace, pid: string): boolean {
  const p = projectById(ws, pid);
  return !!p && LIVE_STATES.has(p.state);
}
function projectHome(ws: Workspace, pid: string): NoteView | undefined {
  const p = projectById(ws, pid);
  if (!p || !projectLive(ws, pid)) return undefined;
  return { id: `${PROJECT_HOME}${p.id}`, kind: 'block', name: `${isEnglish() ? 'Project' : 'Projekt'}: ${p.name}`, ids: [] };
}

export function dueTasks(ws: Workspace, today: string = dayOf()): { overdue: DueTask[]; today: DueTask[] } {
  const home = homes(ws);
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
 * V282 (F-267, allgemeine Regel „Der Name hält, was er verspricht“): „Alle Aufgaben“ zeigt per Umschalt-Rad
 * **Fällig** (überfällig und heute – wie bisher), **Demnächst** (dazu die nächsten `SOON_DAYS` Tage) oder **Alle offen**
 * (jede offene Karte eines Aufgaben-Sheets, dazu jede offene Notiz mit Fälligkeit). Jede Aufgabe nur einmal.
 */
export type TaskShow = 'due' | 'soon' | 'open';
export const TASK_SHOW: readonly TaskShow[] = ['due', 'soon', 'open'];
export const SOON_DAYS = 7;
/** Zeilen in „Alle Aufgaben“, bevor „n weitere zeigen“ erscheint. */
export const DUE_MAX_SHOW = 12;

/**
 * Liste „Alle Aufgaben“ für eine Stellung; `q` filtert nach Titel und Sheet (wie das Filterfeld des Task Desks).
 * V293 (Regel „Eine Aufgabe zeigt, woher sie kommt“): `fromOf` liefert den Titel der Herkunfts-Notiz einer Aufgabe
 * (`noteTasks.pointOrigins`) – das Filterfeld findet die Aufgabe dann auch über diesen Titel.
 * Reihenfolge: mit Termin zuerst (älteste vorn, am selben Tag wichtig/dringend zuerst), dann ohne Termin nach Sheet und Titel.
 * `due` ist leer, wenn die Aufgabe keinen Termin hat.
 */
export function taskList(ws: Workspace, show: TaskShow, today: string = dayOf(), q = '', fromOf?: (taskId: string) => string): DueTask[] {
  const home = homes(ws);
  const until = show === 'due' ? today : show === 'soon' ? shiftDay(today, SOON_DAYS) : undefined;
  const want = fold(q.trim());
  const out: DueTask[] = [];
  for (const n of notesOf(ws)) {
    const sheet = home.get(n.id);
    if (!sheet || !isOpenTask(n)) continue;
    if (until !== undefined) {
      if (!n.due || n.due > until) continue;
    } else if (!n.due && !isTaskSheet(sheet)) continue; // ohne Termin ist nur eine Karte eines Aufgaben-Sheets eine Aufgabe
    const title = titleOf(n);
    if (want && !fold(`${title} ${sheet.name}`).includes(want) && !(fromOf && fold(fromOf(n.id)).includes(want))) continue;
    out.push({ note: n, title, sheet, due: n.due ?? '', late: !!n.due && n.due < today });
  }
  const weight = (n: Note) => (n.important ? 2 : 0) + (n.urgent ? 1 : 0);
  out.sort((a, b) => {
    if (a.due && !b.due) return -1;
    if (!a.due && b.due) return 1;
    if (a.due !== b.due) return a.due < b.due ? -1 : 1;
    return weight(b.note) - weight(a.note) || (a.due ? 0 : a.sheet.name.localeCompare(b.sheet.name, 'de')) || a.title.localeCompare(b.title, 'de');
  });
  return out;
}

/** V282: Wann – für Zeile und Ansage: „überfällig seit …“, „heute“, „morgen“, „Mi 09.12.“, „ohne Termin“. */
export type DueWhen = { k: 'none' } | { k: 'late' | 'today' | 'tomorrow' | 'day'; day: string };
export function dueWhen(due: string, today: string = dayOf()): DueWhen {
  if (!due) return { k: 'none' };
  if (due < today) return { k: 'late', day: due };
  if (due === today) return { k: 'today', day: due };
  if (due === shiftDay(today, 1)) return { k: 'tomorrow', day: due };
  return { k: 'day', day: due };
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

// ---------------------------------------------------------------- V295: abhaken, wo die Aufgabe steht

/**
 * V295 (Regel „Abhaken, wo die Aufgabe steht“): Sheets, in denen „erledigt“ gesetzt wird, wenn der Haken an dieser
 * Stelle gesperrt ist (Ablauf-Board, Abnahme) – leer = hier frei abhakbar. `here` = Sheet der Zeile.
 */
export const taskLock = (ws: Workspace, id: string, here?: string): NoteView[] => lockOf(ws, id, here);

/**
 * Aufgabe aus „Alle Aufgaben“ heraus abhaken – derselbe Weg wie der Haken im Sheet (Boards ziehen nach, wiederkehrende
 * Aufgaben rücken auf den nächsten Termin). Gibt die Notiz von vorher für „Rückgängig“ zurück; gesperrt, fehlend oder
 * schon erledigt → null.
 */
export function checkTask(ws: Workspace, id: string, here: string | undefined, act: Act = {}): { ws: Workspace; before: Note } | null {
  const before = notesOf(ws).find((n) => n.id === id);
  if (!before || !isOpenTask(before) || before.state === 'review' || taskLock(ws, id, here).length) return null;
  const next = toggleDone(ws, id, here, act);
  return next === ws ? null : { ws: next, before };
}

/** „Rückgängig“ nach `checkTask`: die Notiz genau wie vorher (Termin, Stand, Verlauf), Boards ziehen nach. */
export function uncheckTask(ws: Workspace, before: Note): Workspace {
  const notes = notesOf(ws);
  if (!notes.some((n) => n.id === before.id)) return ws;
  return syncBoards({ ...ws, notes: notes.map((n) => (n.id === before.id ? before : n)) }, before.id);
}

/**
 * V295: überfällige oder heute fällige Aufgabe auf morgen schieben („Morgen“ in „Alle Aufgaben“). Gibt die Notiz von
 * vorher für „Rückgängig“ zurück (`uncheckTask` stellt sie wieder her); erledigt, fehlend oder schon später fällig → null.
 */
export function postponeTask(ws: Workspace, id: string, today: string = dayOf(), act: Act = {}): { ws: Workspace; before: Note } | null {
  const before = notesOf(ws).find((n) => n.id === id);
  const to = before ? laterDue(before, today) : null;
  if (!before || !to) return null;
  const next = updateNote(ws, id, { due: to }, act);
  return next === ws ? null : { ws: next, before };
}

/**
 * V296 (Regel „Verschieben, wo der Termin steht“): neuer Termin für „→ Morgen“ – nur bei offenen Aufgaben, die
 * überfällig oder heute fällig sind; sonst null (Knopf fehlt). Gilt für „Alle Aufgaben“ und das Feld „fällig am“ jeder Notiz.
 */
export function laterDue(n: Pick<Note, 'state' | 'due'>, today: string = dayOf()): string | null {
  return isOpenTask(n) && !!n.due && n.due <= today ? shiftDay(today, 1) : null;
}

/** V296 (Mehrfachauswahl in „Alle Aufgaben“, wie Sources F-204): Ergebnis für mehrere Aufgaben in einem Schritt. */
export type TasksResult = { ws: Workspace; before: Note[]; locked: string[] };

/**
 * V296: mehrere Aufgaben abhaken – je Aufgabe derselbe Weg wie `checkTask`. Gesperrte (Ablauf-Board, Abnahme) bleiben
 * offen und stehen in `locked`; `before` = alle geänderten Notizen von vorher (für ein gemeinsames „Rückgängig“).
 */
export function checkTasks(ws: Workspace, items: { note: string; here?: string }[], act: Act = {}): TasksResult {
  let cur = ws;
  const before: Note[] = [];
  const locked: string[] = [];
  for (const it of items) {
    if (taskLock(cur, it.note, it.here).length) {
      locked.push(it.note);
      continue;
    }
    const r = checkTask(cur, it.note, it.here, act);
    if (r) (cur = r.ws, before.push(r.before));
  }
  return { ws: cur, before, locked };
}

/** V296: mehrere Aufgaben auf morgen schieben – nur überfällige und heute fällige (`laterDue`), die übrigen bleiben. */
export function postponeTasks(ws: Workspace, ids: string[], today: string = dayOf(), act: Act = {}): TasksResult {
  let cur = ws;
  const before: Note[] = [];
  for (const id of ids) {
    const r = postponeTask(cur, id, today, act);
    if (r) (cur = r.ws, before.push(r.before));
  }
  return { ws: cur, before, locked: [] };
}

/** V296: gemeinsames „Rückgängig“ – alle Notizen wie vorher, in umgekehrter Reihenfolge (Boards ziehen nach). */
export function uncheckTasks(ws: Workspace, before: Note[]): Workspace {
  return [...before].reverse().reduce((w, n) => uncheckTask(w, n), ws);
}

/** V297: Änderung für mehrere Aufgaben – Termin und/oder Zuständig ('' = leeren). */
export type TasksPatch = { due?: string; assignee?: string };

/**
 * V297 (Mehrfachauswahl, gleicher Aufbau wie „Erledigt“/„Auf morgen“): mehreren offenen Aufgaben in einem Schritt
 * „Fällig am …“ bzw. „Zuständig“ geben. Erledigte, fehlende und solche, die schon so stehen, bleiben unverändert;
 * `before` = geänderte Notizen von vorher (gemeinsames „Rückgängig“ über `uncheckTasks`).
 */
export function patchTasks(ws: Workspace, ids: string[], patch: TasksPatch, act: Act = {}): TasksResult {
  const keys = (Object.keys(patch) as (keyof TasksPatch)[]).filter((k) => patch[k] !== undefined);
  let cur = ws;
  const before: Note[] = [];
  if (!keys.length) return { ws, before, locked: [] };
  for (const id of ids) {
    const n = notesOf(cur).find((x) => x.id === id);
    if (!n || !isOpenTask(n)) continue;
    const diff: TasksPatch = {};
    for (const k of keys) if ((n[k] ?? '') !== patch[k]) diff[k] = patch[k];
    if (!Object.keys(diff).length) continue;
    const next = updateNote(cur, id, diff, act);
    if (next !== cur) (cur = next, before.push(n));
  }
  return { ws: cur, before, locked: [] };
}
