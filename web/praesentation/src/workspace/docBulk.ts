/**
 * V302 (Vorschlag aus V301, Leitsatz „gleicher Aufbau“ – „Mehrere …“ wie in der Notiz-Bibliothek, Docs-Schwerpunkt):
 * mehrere Dokumente in einem Schritt einem Projekt zuordnen bzw. vom Projekt lösen, an eine Notiz hängen oder (V316) von
 * allen Notizen lösen, dazu
 * die Dokumente-Liste nach Projekt filtern. Fehlende und solche, die schon so stehen, bleiben unverändert; `before`
 * für das gemeinsame „Rückgängig“ (`restoreDocs` bzw. `notesBack`).
 */
import { attachDocRef, docsOf } from './docs';
import type { DocFile } from './docs';
import { notesOf, titleOf } from './notes';
import { projectById } from './projects';
import type { Note, Project, Workspace } from './types';

export interface DocBulk {
  ws: Workspace;
  before: DocFile[];
}

/**
 * Projekt für mehrere Dokumente (`project` leer = lösen) – wie `placeDoc`: der Vorgang (`task`) gehört zum alten
 * Projekt und fällt beim Wechsel weg. Ein unbekanntes Projekt ändert nichts.
 */
export function projectDocs(ws: Workspace, ids: string[], project: string | undefined): DocBulk {
  if (project && !projectById(ws, project)) return { ws, before: [] };
  const want = new Set(ids);
  const before: DocFile[] = [];
  const docs = docsOf(ws).map((d) => {
    if (!want.has(d.id) || (d.project ?? undefined) === (project || undefined)) return d;
    before.push(d);
    const { project: _p, task: _t, ...rest } = d;
    return project ? { ...rest, project } : rest;
  });
  return before.length ? { ws: { ...ws, docs }, before } : { ws, before };
}

/** Gemeinsames „Rückgängig“: Dokumente von vorher zurücksetzen (fehlende bleiben weg). */
export function restoreDocs(ws: Workspace, before: DocFile[]): Workspace {
  if (!before.length) return ws;
  const old = new Map(before.map((d) => [d.id, d]));
  return { ...ws, docs: docsOf(ws).map((d) => old.get(d.id) ?? d) };
}

/**
 * Mehrere Dokumente an eine Notiz hängen (Verweis wie „+ Dokument …“). Schon angehängte zählen nicht; `before` = die
 * Notiz von vorher (für „Rückgängig“ über `notesBack`), fehlt, wenn sich nichts ändert.
 */
export function attachDocs(ws: Workspace, ids: string[], noteId: string): { ws: Workspace; before?: Note; done: number } {
  const n = notesOf(ws).find((x) => x.id === noteId);
  if (!n || n.unsaved) return { ws, done: 0 };
  let cur: Note = n;
  let done = 0;
  for (const id of [...new Set(ids)]) {
    const d = docsOf(ws).find((x) => x.id === id);
    if (!d || (cur.attach ?? []).some((a) => a.kind === 'doc' && a.ref === id) || d.task === noteId) continue;
    cur = { ...cur, attach: attachDocRef(cur, d) };
    done++;
  }
  if (!done) return { ws, done: 0 };
  return { ws: { ...ws, notes: (ws.notes ?? []).map((x) => (x.id === noteId ? cur : x)) }, before: n, done };
}

/**
 * V316 (Vorschlag aus V302, „Mehrere …“ für Dokumente um „Von Notiz lösen“): Verweise auf die gewählten Dokumente
 * aus allen Notizen nehmen – das Dokument selbst bleibt in der Dokumente-Liste. `before` = die geänderten Notizen von
 * vorher (für „Rückgängig“ über `notesBack`), `links` = Zahl der gelösten Verweise, `notes` = Zahl der Notizen,
 * `rest` = gewählte Dokumente, die an keiner Notiz hingen.
 */
export function detachDocs(ws: Workspace, ids: string[]): { ws: Workspace; before: Note[]; links: number; rest: number } {
  const want = new Set(ids);
  const before: Note[] = [];
  const hit = new Set<string>();
  let links = 0;
  const notes = notesOf(ws).map((n) => {
    const keep = (n.attach ?? []).filter((a) => !(a.kind === 'doc' && want.has(a.ref)));
    const gone = (n.attach ?? []).length - keep.length;
    if (!gone) return n;
    for (const a of n.attach ?? []) if (a.kind === 'doc' && want.has(a.ref)) hit.add(a.ref);
    before.push(n);
    links += gone;
    const { attach: _a, ...rest } = n;
    return keep.length ? { ...n, attach: keep } : (rest as Note);
  });
  if (!before.length) return { ws, before, links: 0, rest: want.size };
  return { ws: { ...ws, notes }, before, links, rest: [...want].filter((id) => !hit.has(id)).length };
}

/** Wie viele der gewählten Dokumente hängen an mindestens einer Notiz? (Knopf „Von Notizen lösen“ nur dann aktiv) */
export const docsOnNotes = (ws: Workspace, ids: readonly string[]): number => {
  const want = new Set(ids);
  const on = new Set<string>();
  for (const n of notesOf(ws)) for (const a of n.attach ?? []) if (a.kind === 'doc' && want.has(a.ref)) on.add(a.ref);
  return on.size;
};

/** Projekte dieser Dokumente mit Anzahl, meiste zuerst (wie `projectsOfNotes`). */
export function projectsOfDocs(ws: Workspace, docs: readonly DocFile[]): { project: Project; count: number }[] {
  const n = new Map<string, number>();
  for (const d of docs) if (d.project) n.set(d.project, (n.get(d.project) ?? 0) + 1);
  return [...n]
    .map(([id, count]) => ({ project: projectById(ws, id), count }))
    .filter((x): x is { project: Project; count: number } => !!x.project)
    .sort((a, b) => b.count - a.count || a.project.name.localeCompare(b.project.name, 'de'));
}

/** Dokumente eines Projekts – `'-'` = ohne (bekanntes) Projekt. */
export const docsInProject = (ws: Workspace, docs: readonly DocFile[], id: string): DocFile[] =>
  id === '-' ? docs.filter((d) => !projectById(ws, d.project)) : docs.filter((d) => d.project === id);

/** Notizen als Ziel für „An Notiz hängen“: gespeichert, nicht archiviert, Titel passt; zuletzt geänderte zuerst. */
export function noteTargets(ws: Workspace, q: string, limit = 8): Note[] {
  const f = q.trim().toLowerCase();
  return notesOf(ws)
    .filter((n) => !n.unsaved && n.state !== 'archived' && (!f || titleOf(n).toLowerCase().includes(f)))
    .sort((a, b) => (b.changed ?? b.created) - (a.changed ?? a.created))
    .slice(0, limit);
}
