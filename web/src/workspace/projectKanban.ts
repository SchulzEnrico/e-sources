/**
 * V120 (F-230 Nächste Schritte 5, F-231): Kanban im Project Desk – Rad „Ansicht“ › Kanban zeigt das Kanban-Sheet
 * des Projekts (Besitzer = Projekt, wie nach einem Trello-Import). Gibt es noch keins, legt `makeProjectBoard` eines an
 * und legt die Vorgänge des Projekts als Karten in die Spalte, die zu ihrem Zustand passt (wie „Verschieben nach …“).
 * Karten, die neu auf einem Projekt-Kanban entstehen, gehören zum Projekt (`addTask` in sheets.ts).
 * Alles hier ist rein.
 */
import type { Note, NoteColumn, NoteView, Project, Sprint, Workspace } from './types';
import { createView, idsIn, noteById, notesOf, placeNote, removeFromView, viewById, viewsOf, type Act } from './notes';
import { colFor, homesOf, mirrorCard } from './mirrors';
import { boundProject } from './deskProject';
import { activeSprint, scrumOn, sprintTasks } from './sprints';
import { flowsOf, moveToSheet } from './sheets';
import { projectById } from './projects';
import { cardsOf } from './trello';

/** Kanban-Sheets des Projekts (Besitzer = Projekt), in der Reihenfolge der Library. */
export function projectBoards(ws: Workspace, pid: string): NoteView[] {
  return viewsOf(ws).filter((v) => v.kind === 'kanban' && v.owner?.kind === 'project' && v.owner.id === pid);
}

/** Vorgänge, die Karten werden: ohne Unter-Vorgänge, nicht archiviert, nicht schon auf einem anderen Kanban. */
export function boardCandidates(ws: Workspace, pid: string): { cards: Note[]; elsewhere: Note[] } {
  const { cards } = cardsOf(ws, pid);
  const open = cards.filter((n) => n.state !== 'archived');
  const elsewhere = open.filter((n) => flowsOf(ws, n.id).some((v) => v.kind === 'kanban'));
  return { cards: open.filter((n) => !elsewhere.includes(n)), elsewhere };
}

export type MadeBoard = { ws: Workspace; id: string; cards: number; elsewhere: number };

/** Kanban-Sheet für das Projekt anlegen (Name = Projektname) und die Vorgänge einsortieren. */
export function makeProjectBoard(ws: Workspace, pid: string, opts: { id?: string; makeId?: () => string; by?: string; now?: number } = {}): MadeBoard | null {
  const p = projectById(ws, pid);
  if (!p) return null;
  const made = createView(ws, 'kanban', p.name, { id: opts.id, makeId: opts.makeId });
  let next: Workspace = { ...made.ws, noteViews: viewsOf(made.ws).map((v) => (v.id === made.id ? { ...v, owner: { kind: 'project', id: pid } } : v)) };
  const { cards, elsewhere } = boardCandidates(ws, pid);
  // Reihenfolge wie in der Library (Gliederung)
  const order = new Map(notesOf(ws).map((n, i) => [n.id, i]));
  let placed = 0;
  for (const n of [...cards].sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))) {
    const r = moveToSheet(next, n.id, '', made.id, { by: opts.by, now: opts.now });
    if (r.ok) {
      next = r.ws;
      placed++;
    }
  }
  return { ws: next, id: made.id, cards: placed, elsewhere: elsewhere.length };
}

/**
 * V215 (F-104 S12, Doc V211): Persönliche Kanban-Sheets haben keine eigenen Sprints. Liegt das Sheet auf einem an ein
 * Projekt gebundenen Desk (Inside), gelten die Sprints dieses Projekts: Ergebnis = Projekt und laufender Sprint, sonst
 * `undefined` (Projekt-Boards regeln das selbst, klassisches Vorgehen und kein laufender Sprint zeigen nichts).
 */
export function insideSprint(ws: Workspace, desk: string, sheetId: string): { p: Project; run: Sprint } | undefined {
  const v = viewById(ws, sheetId);
  if (!v || v.kind !== 'kanban' || v.owner?.kind === 'project') return undefined;
  const pid = boundProject(ws, desk);
  const p = pid ? projectById(ws, pid) : undefined;
  if (!p || !scrumOn(p)) return undefined;
  const run = activeSprint(p);
  return run ? { p, run } : undefined;
}

/** V218 (F-104): Stories des Sprints, die noch nicht auf dem Sheet liegen (ohne archivierte), in Backlog-Reihenfolge. */
export function sprintStoriesMissing(ws: Workspace, sheetId: string, pid: string, sid: string): Note[] {
  const v = viewById(ws, sheetId);
  if (!v || v.kind !== 'kanban') return [];
  const on = new Set(idsIn(v));
  return sprintTasks(ws, pid, sid).filter((n) => n.state !== 'archived' && !on.has(n.id));
}

/**
 * V218 (F-104): „Sprint-Stories hierher holen …“ – die gewählten Stories aufs persönliche Board. Liegt eine Story schon
 * auf einem Kanban (z. B. dem Projekt-Board), kommt sie als Spiegel (wie Trello „Karte spiegeln“: der Zustand wird
 * dort bestimmt); sonst wird sie hier normal in die Spalte gelegt, die zu ihrem Zustand passt. Der Zustand bleibt.
 */
export function pullSprintStories(
  ws: Workspace,
  sheetId: string,
  ids: string[],
  opts: Act & { colState: (c: NoteColumn) => string },
): { ws: Workspace; mirrored: string[]; placed: string[] } {
  let next = ws;
  const mirrored: string[] = [];
  const placed: string[] = [];
  for (const id of ids) {
    const v = viewById(next, sheetId);
    const n = noteById(next, id);
    if (!v || v.kind !== 'kanban' || !(v.cols ?? []).length || !n || idsIn(v).includes(id)) continue;
    if (homesOf(next, id).length) {
      const r = mirrorCard(next, id, sheetId, opts);
      if (r.ok) (next = r.ws), mirrored.push(id);
    } else {
      const r = placeNote(next, id, { view: sheetId, col: colFor(v, n.state, opts.colState)?.id }, { now: opts.now, by: opts.by, also: true });
      if (r.ok) (next = r.ws), placed.push(id);
    }
  }
  return { ws: next, mirrored, placed };
}

/** V218: Rückgängig zu `pullSprintStories` – die Karten verlassen nur dieses Board (Spiegel samt Markierung). */
export function unpullSprintStories(ws: Workspace, sheetId: string, ids: string[], act: Act = {}): Workspace {
  let next = ws;
  for (const id of ids) {
    const v = viewById(next, sheetId);
    if (!v || !idsIn(v).includes(id)) continue;
    next = removeFromView(next, id, sheetId, act);
  }
  // Spiegel-Markierungen der zurückgenommenen Karten entfernen
  const gone = new Set(ids);
  return {
    ...next,
    noteViews: viewsOf(next).map((x) => {
      if (x.id !== sheetId || x.kind !== 'kanban' || !x.mirrors?.some((m) => gone.has(m))) return x;
      const { mirrors, ...rest } = x;
      const keep = mirrors.filter((m) => !gone.has(m));
      return keep.length ? { ...rest, mirrors: keep } : rest;
    }),
  };
}

/** V215: Karten eines Sheets, die zum Sprint gehören (für „n von m Karten im Sprint“). */
export const sprintCards = (ws: Workspace, sheetId: string, sprintId: string): number => {
  const v = viewById(ws, sheetId);
  if (!v) return 0;
  return (v.cols ?? []).flatMap((c) => c.ids).filter((id) => {
    const n = noteById(ws, id);
    return !!n && n.sprint === sprintId && n.state !== 'archived';
  }).length;
};
