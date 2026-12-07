/**
 * V192 (F-250, Doc „V190 – Layouts für die Aufgaben-Pads im Task Desk“, L6 Vorschlag ✓): Main Stage im Task Desk.
 * Wie im Source Desk eine große, feste Fläche – hier ein reserviertes Blatt `@stage` im Teilungsbaum der Aufgaben-Pads.
 * Sie zeigt ein Dokument, eine Notiz oder ein Portal dieses Desks; die Kacheln ordnen sich darum. Das aktive
 * Aufgaben-Layout merkt sich, was auf der Stage liegt (`NotesLayout.stage`), der Baum merkt sich, wo sie liegt.
 */
import { REST_TEXT as R } from './terms';
import * as T from './tree';
import type { Note, Workspace } from './types';
import { STAGE_LEAF, inRealm, setLayoutStage } from './notesLayouts';
import { docById, docsOf } from './docs';
import { noteById, notesOf } from './notes';
import { panelsIn } from './workspace';

export { STAGE_LEAF };
export type TaskStageKind = 'doc' | 'note' | 'portal';
export interface TaskStage {
  kind: TaskStageKind;
  id: string;
}

/** Was die Main Stage im Task Desk dieses Desks zeigt (aktives Aufgaben-Layout). */
export function taskStageOf(ws: Workspace, desk: string): TaskStage | undefined {
  const d = ws.deskNotes?.[desk]?.tasks;
  return (d?.list.find((l) => l.id === d.active) ?? d?.list[0])?.stage;
}

/** Gibt es den Inhalt noch? (Dokument entfernt, Notiz gelöscht, Portal geschlossen → Stage leer) */
export function stageAlive(ws: Workspace, desk: string, st: TaskStage | undefined): boolean {
  if (!st) return false;
  if (st.kind === 'doc') return !!docById(ws, st.id);
  if (st.kind === 'note') return !!noteById(ws, st.id);
  return panelsIn(ws.panels, desk).some((p) => p.id === st.id);
}

const noteTitle = (ws: Workspace, id: string): string => {
  const n = noteById(ws, id);
  return (n && (n.title || n.text.split('\n')[0]?.replace(/^[#\s*-]+/, '').slice(0, 80))) || R.untitled;
};

/** Name des Inhalts für Kopf, Meldungen und Bildschirmleser. */
export function stageName(ws: Workspace, st: TaskStage): string {
  if (st.kind === 'doc') return docById(ws, st.id)?.name ?? '';
  if (st.kind === 'note') return noteTitle(ws, st.id);
  return ws.panels.find((p) => p.id === st.id)?.name ?? '';
}

/** Stage setzen (`null` = lösen). `undo` = vorheriger Stand für „Rückgängig“ am Ort. */
export function setTaskStage(ws: Workspace, desk: string, st: TaskStage | null): { ws: Workspace; undo: TaskStage | null } {
  const prev = taskStageOf(ws, desk) ?? null;
  if (prev && st && prev.kind === st.kind && prev.id === st.id) return { ws, undo: prev };
  return { ws: inRealm(ws, desk, 'tasks', (w) => setLayoutStage(w, desk, st)), undo: prev };
}

/** Anteil der Stage, wenn sie neu in einen Baum kommt (die Kacheln teilen sich den Rest). */
export const STAGE_SHARE = 0.6;

/**
 * Blatt `@stage` in den Baum (links, 60 %) bzw. heraus. Liegt es schon im Baum, bleibt es, wo der Anwender es hat.
 */
export function withStageLeaf(tree: T.Node | null, on: boolean): T.Node | null {
  if (!on) return tree && T.hasLeaf(tree, STAGE_LEAF) ? T.removeLeaf(tree, STAGE_LEAF) : tree;
  if (!tree) return { id: STAGE_LEAF };
  if (T.hasLeaf(tree, STAGE_LEAF)) return tree;
  return { dir: 'row', children: [{ id: STAGE_LEAF }, tree], sizes: [STAGE_SHARE, 1 - STAGE_SHARE] };
}

export interface StageChoice extends TaskStage {
  name: string;
  /** kurze Zusatzangabe (Dateiart, Zustand, Zahl der Tabs) */
  hint: string;
}

/** Auswahl für „Auf die Main Stage …“: Dokumente, Notizen (zuletzt geändert zuerst), Portale dieses Desks. */
export function stageChoices(ws: Workspace, desk: string, query = '', limit = 40): StageChoice[] {
  const q = query.trim().toLowerCase();
  const hit = (s: string) => !q || s.toLowerCase().includes(q);
  const docs: StageChoice[] = [...docsOf(ws)]
    .sort((a, b) => (b.saved ?? b.at).localeCompare(a.saved ?? a.at))
    .filter((d) => hit(d.name))
    .slice(0, limit)
    .map((d) => ({ kind: 'doc', id: d.id, name: d.name, hint: d.kind }));
  const lastAt = (n: Note) => n.trail?.at(-1)?.at ?? 0;
  const notes: StageChoice[] = notesOf(ws)
    .filter((n) => !n.template && n.state !== 'archived')
    .map((n) => ({ n, name: noteTitle(ws, n.id) }))
    .filter((x) => hit(x.name))
    .sort((a, b) => lastAt(b.n) - lastAt(a.n))
    .slice(0, limit)
    .map(({ n, name }) => ({ kind: 'note', id: n.id, name, hint: n.state }));
  const portals: StageChoice[] = panelsIn(ws.panels, desk)
    .filter((p) => hit(p.name))
    .slice(0, limit)
    .map((p) => ({ kind: 'portal', id: p.id, name: p.name, hint: String(p.tabs.length) }));
  return [...docs, ...notes, ...portals];
}
