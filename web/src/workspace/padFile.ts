/**
 * A514 (F-206, Doc V82 N9): ein Pad als Datei speichern und als neues Pad wieder laden – wie „Slot als Datei“ (F-158).
 *
 * In der Datei: die Sheets des Pads (Art, Name, Spalten, eigene Felder) und ihre Notizen samt Unter-Notizen, wie sie zu
 * sehen sind (Titel, Text, Zustand, Termine, Schlagworte, Kategorie …). Nie dabei: Personen, Kommentare und Verlauf,
 * Zeiteinträge, Projekte, Sources, Anhänge, Erinnerungen, abgelegte Notizen und archivierte Spalten. Jedes Feld steht
 * einzeln in der Liste (Lehre 523), damit später ergänzte Felder nicht ungefragt mitreisen; beim Laden gilt dieselbe Liste.
 */
import { PAD_SHEETS_MAX } from './noteObjects';
import { activeIdsIn, childrenOf, deleteNote, deleteView, importNotes, isEmptyDraft, mapRefs, noteById, parseNoteViews, parseNotes, shownNote, viewById, viewsOf } from './notes';
import * as Pd from './pads';
import { type SlotCategory, categoriesFor, mapCategories, parseSlotCategories } from './slotFile';
import type { Note, NoteColumn, NoteView, PadPlace, Workspace } from './types';
import { newId } from './workspace';

export const PAD_FORMAT = 'e-sources-pad';
export const PAD_VERSION = 1;

export interface PadFile {
  format: typeof PAD_FORMAT;
  version: number;
  savedAt: string;
  /** Sheets in der Reihenfolge der Reiter; Ids gelten nur innerhalb der Datei. */
  sheets: NoteView[];
  /** Platz des sichtbaren Sheets. */
  active: number;
  notes: Note[];
  categories: SlotCategory[];
}

type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);
const pick = (o: Raw, keys: readonly string[]): Raw => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));

const NOTE_KEYS = ['id', 'title', 'text', 'state', 'waitReason', 'parent', 'category', 'tags', 'important', 'urgent', 'notBefore', 'due', 'dueTime', 'repeat', 'template', 'milestone', 'fields', 'created', 'changed'] as const;
const VIEW_KEYS = ['id', 'kind', 'name', 'ids', 'category', 'review', 'noCovers', 'fields'] as const;
const COL_KEYS = ['id', 'name', 'ids', 'wip', 'state', 'color'] as const;

/** Notiz auf die erlaubten Felder kürzen – beim Speichern und beim Laden gleich. */
function cleanNote(n: Raw): Raw {
  const out: Raw = { ...pick(n, NOTE_KEYS), trail: [] };
  // Titelbild: nur die Farbe, das Bild liegt auf dem Gerät
  if (isObj(n.cover) && n.cover.color) out.cover = pick(n.cover, ['color', 'size']);
  if (Array.isArray(n.after)) out.after = n.after.filter(isObj).map((l) => pick(l, ['id', 'rel', 'lag', 'wait']));
  if (isObj(n.effort) && n.effort.plan !== undefined) out.effort = { plan: n.effort.plan };
  return out;
}
function cleanView(v: Raw): Raw {
  return { ...pick(v, VIEW_KEYS), ...(Array.isArray(v.cols) ? { cols: v.cols.filter(isObj).map((c) => pick(c, COL_KEYS)) } : {}) };
}

// ---------------------------------------------------------------- Speichern

/** Datei-Inhalt eines Pads; null = keine Sheets (nur Dokumente oder ES-zen). */
export function padToFile(ws: Workspace, padId: string, now = new Date()): PadFile | null {
  const pad = Pd.padById(ws, padId);
  const views = (pad?.sheets ?? []).flatMap((s) => viewById(ws, s) ?? []);
  if (!pad || !views.length) return null;
  const ids = new Set<string>();
  const take = (id: string) => {
    const n = noteById(ws, id);
    if (!n || ids.has(id) || shownNote(n).state === 'archived' || isEmptyDraft(ws, n)) return;
    ids.add(id);
    for (const c of childrenOf(ws, id)) take(c.id);
  };
  views.flatMap(activeIdsIn).forEach(take);
  // Kennungen nur für die Datei: n1, n2 … und s1, s2 …
  const noteIds = new Map((ws.notes ?? []).filter((n) => ids.has(n.id)).map((n, i) => [n.id, `n${i + 1}`]));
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
  return {
    format: PAD_FORMAT,
    version: PAD_VERSION,
    savedAt: now.toISOString(),
    sheets,
    active: Math.max(0, views.findIndex((v) => v.id === pad.active)),
    notes,
    categories: categoriesFor(ws, [...notes, ...sheets].map((x) => x.category)),
  };
}

/** Dateiname, z. B. „e-sources-pad-einkauf.json“. */
export function padFileName(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40)
    .replace(/^-+|-+$/g, '');
  return `e-sources-pad${slug ? `-${slug}` : ''}.json`;
}

// ---------------------------------------------------------------- Laden

export type PadRead = { ok: true; file: PadFile } | { ok: false; error: 'json' | 'format' | 'newer' | 'empty' };

/** True, wenn der Text wie eine Pad-Datei aussieht (für „Aus Datei laden …“). */
export function isPadFile(text: string): boolean {
  try {
    const d: unknown = JSON.parse(text);
    return isObj(d) && d.format === PAD_FORMAT;
  } catch {
    return false;
  }
}

export function readPadFile(text: string): PadRead {
  let d: unknown;
  try {
    d = JSON.parse(text);
  } catch {
    return { ok: false, error: 'json' };
  }
  if (!isObj(d) || d.format !== PAD_FORMAT) return { ok: false, error: 'format' };
  if (typeof d.version !== 'number' || d.version > PAD_VERSION) return { ok: false, error: 'newer' };
  const categories = parseSlotCategories(d.categories);
  const cats = new Set(categories.map((c) => c.id));
  const notes = parseNotes((Array.isArray(d.notes) ? d.notes : []).filter(isObj).map(cleanNote), cats);
  const raw = (Array.isArray(d.sheets) ? d.sheets : []).filter(isObj).slice(0, PAD_SHEETS_MAX);
  const sheets = parseNoteViews(raw.map(cleanView), new Set(notes.map((n) => n.id)), cats);
  if (!sheets.length) return { ok: false, error: 'empty' };
  const front = typeof d.active === 'number' ? raw[d.active]?.id : undefined;
  return {
    ok: true,
    file: { format: PAD_FORMAT, version: d.version, savedAt: typeof d.savedAt === 'string' ? d.savedAt : '', sheets, active: Math.max(0, sheets.findIndex((v) => v.id === front)), notes, categories },
  };
}

export interface PadLoadAt {
  desk: string;
  /** Id des neuen Pads. */
  id: string;
  area: Pd.PadArea;
  place?: PadPlace;
}

/** Datei als neues Pad oben auf den Desk legen: neue Ids, belegte Sheet-Namen bekommen eine Nummer. Was da ist, bleibt. */
export function loadPad(ws: Workspace, file: PadFile, at: PadLoadAt, makeId: () => string = newId): Workspace {
  if (Pd.padById(ws, at.id)) return ws;
  const taken = new Set(viewsOf(ws).map((v) => v.name.toLowerCase()));
  const sheets = file.sheets.map((v) => {
    let name = v.name;
    for (let i = 2; taken.has(name.toLowerCase()); i++) name = `${v.name} ${i}`;
    taken.add(name.toLowerCase());
    return { ...v, name };
  });
  const { categories, map } = mapCategories(ws, file.categories, makeId);
  const moved = importNotes({ ...ws, categories }, file.notes, sheets, map, makeId);
  const ids = sheets.map((v) => moved.viewIds.get(v.id)!);
  let next = Pd.createPad(moved.ws, at.desk, ids, { id: at.id, place: at.place }).ws;
  next = Pd.showSheet(next, at.id, ids[file.active] ?? ids[0]);
  if (at.area === 'notes') next = Pd.setNotesOnly(next, [at.id], true);
  if (at.area === 'tasks') next = Pd.setTasksOnly(next, [at.id], true);
  return Pd.dropFillers(next, [at.desk]);
}

/** „Rückgängig“ nach dem Laden: Pad, seine Sheets und deren Notizen verschwinden; angelegte Kategorien bleiben. */
export function unloadPad(ws: Workspace, padId: string): Workspace {
  const pad = Pd.padById(ws, padId);
  if (!pad) return ws;
  let next = ws;
  for (const s of pad.sheets) for (const id of [...(viewById(next, s) ? activeIdsIn(viewById(next, s)!) : [])]) next = deleteNote(next, id)?.ws ?? next;
  next = Pd.closePad(next, padId);
  for (const s of pad.sheets) next = deleteView(next, s)?.ws ?? next;
  return next;
}
