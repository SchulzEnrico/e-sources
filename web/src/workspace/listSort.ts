/**
 * V302 (Vorschlag V301, Leitsatz „gleicher Aufbau“): Rad „Sortieren“ für die Notiz-Bibliothek und die
 * Dokumente-Liste – dieselbe Stelle, dieselbe Bedienung. Ab Werk bleibt die bisherige Reihenfolge (Notizen wie
 * angelegt, Dokumente neueste zuerst). Gewählt wird je Liste und Gerät (`esource.listSort.v1`).
 */
import type { DocFile } from './docs';
import { stateOf, titleOf } from './notes';
import type { Note, NoteState, Workspace } from './types';

export type NoteSort = 'created' | 'changed' | 'title' | 'state';
export type DocSort = 'saved' | 'name' | 'kind';
export const NOTE_SORTS: NoteSort[] = ['created', 'changed', 'title', 'state'];
export const DOC_SORTS: DocSort[] = ['saved', 'name', 'kind'];
/** Zustände in Arbeitsreihenfolge – offene Arbeit zuerst, Erledigtes zuletzt */
const STATE_ORDER: NoteState[] = ['doing', 'review', 'waiting', 'open', 'done', 'archived'];
const cmp = (a: string, b: string) => a.localeCompare(b, 'de', { sensitivity: 'base', numeric: true });

/** Notizen sortieren; bei Gleichstand bleibt die gegebene Reihenfolge (stabil). */
export function sortNotes(ws: Workspace, notes: readonly Note[], by: NoteSort): Note[] {
  if (by === 'created') return [...notes];
  const at = new Map(notes.map((n, i) => [n.id, i]));
  const tie = (a: Note, b: Note) => (at.get(a.id) ?? 0) - (at.get(b.id) ?? 0);
  const rank = (n: Note) => STATE_ORDER.indexOf(stateOf(ws, n).state);
  return [...notes].sort((a, b) => {
    if (by === 'changed') return (b.changed ?? b.created) - (a.changed ?? a.created) || tie(a, b);
    if (by === 'title') return cmp(titleOf(a), titleOf(b)) || tie(a, b);
    return rank(a) - rank(b) || cmp(titleOf(a), titleOf(b)) || tie(a, b);
  });
}

/** Dokumente sortieren: neueste zuerst (wie bisher), Name A–Z oder nach Art, dann Name. */
export function sortDocs(docs: readonly DocFile[], by: DocSort, kindName: (k: DocFile['kind']) => string = (k) => k): DocFile[] {
  const when = (d: DocFile) => d.saved ?? d.at;
  return [...docs].sort((a, b) => {
    if (by === 'name') return cmp(a.name, b.name);
    if (by === 'kind') return cmp(kindName(a.kind), kindName(b.kind)) || cmp(a.name, b.name);
    return when(b).localeCompare(when(a));
  });
}

const KEY = 'esource.listSort.v1';
type Saved = { notes?: NoteSort; docs?: DocSort };
export function readSort(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return {
      ...(NOTE_SORTS.includes(v?.notes) ? { notes: v.notes } : {}),
      ...(DOC_SORTS.includes(v?.docs) ? { docs: v.docs } : {}),
    };
  } catch {
    return {};
  }
}
export function saveSort(patch: Saved): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readSort(), ...patch }));
  } catch {
    /* Speicher voll oder gesperrt – die Sortierung gilt dann nur bis zum Neuladen */
  }
}
