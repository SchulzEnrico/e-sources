/**
 * A515 (F-158, F-206): Notizen und Sheets für Dateien zum Weitergeben – eine Feldliste für Slot- und Pad-Datei.
 *
 * Mit: was zu sehen ist (Titel, Text, Zustand, Termine, Schlagworte, Kategorie …) samt Unter-Notizen. Nie dabei: Personen,
 * Kommentare und Verlauf, Zeiteinträge, Kosten, Projekte, Sources, Anhänge, Erinnerungen, abgelegte Notizen und archivierte
 * Spalten. Jedes Feld steht einzeln in der Liste (Lehre 523), damit später ergänzte Felder nicht ungefragt mitreisen.
 */
import { activeIdsIn, childrenOf, isEmptyDraft, mapRefs, noteById, shownNote } from './notes';
import type { Note, NoteColumn, NoteView, Workspace } from './types';

export type Raw = Record<string, unknown>;
export const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);
const pick = (o: Raw, keys: readonly string[]): Raw => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));

const NOTE_KEYS = ['id', 'title', 'text', 'state', 'waitReason', 'parent', 'category', 'tags', 'important', 'urgent', 'notBefore', 'due', 'dueTime', 'repeat', 'repeatEnd', 'template', 'milestone', 'fields', 'created', 'changed'] as const;
const VIEW_KEYS = ['id', 'kind', 'name', 'ids', 'category', 'review', 'noCovers', 'fields'] as const;
const COL_KEYS = ['id', 'name', 'ids', 'wip', 'state', 'color'] as const;

/** Notiz auf die erlaubten Felder kürzen. */
export function cleanNote(n: Raw): Raw {
  const out: Raw = { ...pick(n, NOTE_KEYS), trail: [] };
  // Titelbild: Farbe oder Schlüssel des Bildes, das Bild selbst legt `withPics` (filePics.ts) in die Datei (A518)
  if (isObj(n.cover)) out.cover = pick(n.cover, [n.cover.color ? 'color' : 'img', 'size']);
  if (Array.isArray(n.after)) out.after = n.after.filter(isObj).map((l) => pick(l, ['id', 'rel', 'lag', 'wait']));
  if (isObj(n.effort) && n.effort.plan !== undefined) out.effort = { plan: n.effort.plan };
  return out;
}
export function cleanView(v: Raw): Raw {
  return { ...pick(v, VIEW_KEYS), ...(Array.isArray(v.cols) ? { cols: v.cols.filter(isObj).map((c) => pick(c, COL_KEYS)) } : {}) };
}

export interface NotePack {
  notes: Note[];
  views: NoteView[];
  /** Id hier → Kennung in der Datei (n1, n2 … und s1, s2 …). */
  noteIds: Map<string, string>;
  viewIds: Map<string, string>;
}

/**
 * Sheets `views` mit ihren Notizen für eine Datei. `open` = Notizen, die für sich offen sind (Tab eines Portals): Sie kommen
 * auch abgelegt mit, denn sie sind zu sehen. Sonst fehlen abgelegte Notizen, leere Entwürfe fehlen immer.
 */
export function packNotes(ws: Workspace, views: readonly NoteView[], open: readonly string[] = []): NotePack {
  const ids = new Set<string>();
  const take = (id: string, seen = false) => {
    const n = noteById(ws, id);
    if (!n || ids.has(id) || (!seen && shownNote(n).state === 'archived') || isEmptyDraft(ws, n)) return;
    ids.add(id);
    for (const c of childrenOf(ws, id)) take(c.id);
  };
  open.forEach((id) => take(id, true));
  views.flatMap(activeIdsIn).forEach((id) => take(id));
  const noteIds = new Map((ws.notes ?? []).filter((n) => ids.has(n.id)).map((n, i) => [n.id, `n${i + 1}`]));
  const viewIds = new Map(views.map((v, i) => [v.id, `s${i + 1}`]));
  const inFile = (list: readonly string[]) => list.flatMap((x) => noteIds.get(x) ?? []);
  const notes = (ws.notes ?? [])
    .filter((n) => noteIds.has(n.id))
    .map((n0) => {
      const n = shownNote(n0);
      const { parent, ...rest } = n;
      const after = n.after?.flatMap((l) => (noteIds.has(l.id) ? [{ ...l, id: noteIds.get(l.id)! }] : []));
      const up = parent && noteIds.get(parent);
      return cleanNote({ ...rest, id: noteIds.get(n.id)!, text: mapRefs(n.text, (id) => noteIds.get(id) ?? null), after: after?.length ? after : undefined, ...(up ? { parent: up } : {}) }) as unknown as Note;
    });
  const sheets = views.map((v, i) => {
    const cols = v.cols?.map((c, j): NoteColumn => ({ ...c, id: `s${i + 1}c${j + 1}`, ids: inFile(c.ids) }));
    return cleanView({ ...v, id: `s${i + 1}`, ids: inFile(v.ids), cols } as unknown as Raw) as unknown as NoteView;
  });
  return { notes, views: sheets, noteIds, viewIds };
}
