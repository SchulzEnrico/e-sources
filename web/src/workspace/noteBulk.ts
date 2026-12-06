/**
 * V300 (Leitsatz „gleicher Aufbau“ – „Mehrere …“ in der Notiz-Bibliothek, Vorschlag aus V299): mehrere Notizen in
 * einem Schritt archivieren. Schon archivierte, fehlende und ungespeicherte Entwürfe bleiben unverändert. `before` =
 * geänderte Notizen von vorher – „Rückgängig“ stellt sie gemeinsam wieder her (`restoreNotes`, gleiche Regel wie
 * „Erledigt“ bei mehreren Aufgaben, V296). Kanbans ziehen nach (`syncBoards`).
 */
import type { Act } from './notes';
import { notesOf, setState } from './notes';
import { syncBoards } from './sheets';
import { uncheckTasks } from './taskDesk';
import type { Note, Workspace } from './types';

export interface BulkResult {
  ws: Workspace;
  before: Note[];
}

export function archiveNotes(ws: Workspace, ids: string[], act: Act = {}): BulkResult {
  let cur = ws;
  const before: Note[] = [];
  for (const id of [...new Set(ids)]) {
    const n = notesOf(cur).find((x) => x.id === id);
    if (!n || n.unsaved || n.state === 'archived') continue;
    const next = setState(cur, id, 'archived', act);
    if (next === cur) continue;
    before.push(n);
    cur = syncBoards(next, id);
  }
  return { ws: cur, before };
}

/** Gemeinsames „Rückgängig“ für Mehrfach-Änderungen an Notizen: Notizen von vorher zurücksetzen (Kanbans ziehen nach). */
export const restoreNotes = (ws: Workspace, before: Note[]): Workspace => uncheckTasks(ws, before);
