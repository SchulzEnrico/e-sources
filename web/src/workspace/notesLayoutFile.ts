/**
 * A512 (F-210, NF-08): Notizen- und Aufgaben-Layouts als Datei speichern und laden – wie Board-Vorlagen.
 *
 * In der Datei: Name, Anordnung je Bildschirm-Einstellung und je Pad seine Sheets mit Art, Name und bei Kanban den Spalten.
 * Nie dabei: Notizen, Besitzer, Beobachter, Verweise auf eigene Inhalte (Projekt, Sources, Main Stage) und Ids. Laden legt
 * leere Sheets an und lässt das aktive Layout, wie es ist.
 */
import { cleanCols } from './boardTemplates';
import { PAD_SHEETS_MAX } from './noteObjects';
import { createView, deleteView, viewById, viewsOf } from './notes';
import * as NL from './notesLayouts';
import { isEmptySheet } from './pads';
import * as T from './tree';
import type { NoteViewKind, Pad, Workspace } from './types';
import { newId } from './workspace';

export const LAYOUT_FORMAT = 'e-sources-notizen-layout';
export const LAYOUT_VERSION = 1;
/** Mehr Pads passen auf keinen Desk; schützt vor fremden Dateien. */
export const FILE_PADS_MAX = 24;
const KINDS: readonly NoteViewKind[] = ['block', 'todo', 'kanban', 'eisenhower'];
const KEY = /^[a-z0-9-]{1,30}:(landscape|portrait)$/;
const TREES_MAX = 20;

export interface FileSheet {
  kind: NoteViewKind;
  name: string;
  cols?: ReturnType<typeof cleanCols>;
  review?: true;
}
export interface FilePad {
  sheets: FileSheet[];
  /** Platz des sichtbaren Sheets. */
  active: number;
}
export interface FileLayout {
  name: string;
  pads: FilePad[];
  /** Blätter = Platz des Pads in `pads`. */
  trees?: Record<string, T.Node>;
}
export interface NotesLayoutFile {
  format: typeof LAYOUT_FORMAT;
  version: number;
  savedAt: string;
  realm: NL.LayoutRealm;
  layout: FileLayout;
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const clip = (v: unknown, max = 60) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Baum auf neue Blätter umschreiben; unbekannte Blätter (auch die Main Stage) fallen weg, die Nachbarn füllen den Platz. */
function mapTree(t: T.Node, to: ReadonlyMap<string, string>): T.Node | null {
  if (T.isLeaf(t)) return to.has(t.id) ? { id: to.get(t.id)! } : null;
  const kept = t.children.flatMap((c, i) => {
    const n = mapTree(c, to);
    return n ? [{ n, s: t.sizes[i] }] : [];
  });
  if (kept.length < 2) return kept[0]?.n ?? null;
  const sum = kept.reduce((a, k) => a + k.s, 0);
  return { dir: t.dir, children: kept.map((k) => k.n), sizes: kept.map((k) => k.s / sum) };
}
function mapTrees(trees: Record<string, T.Node> | undefined, to: ReadonlyMap<string, string>): Record<string, T.Node> | undefined {
  const out = Object.fromEntries(Object.entries(trees ?? {}).flatMap(([k, t]) => {
    const n = mapTree(t, to);
    return n ? [[k, n]] : [];
  }));
  return Object.keys(out).length ? out : undefined;
}

// ---------------------------------------------------------------- Speichern

function toFile(ws: Workspace, name: string, content: NL.NotesLayoutContent, trees: Record<string, T.Node> | undefined, realm: NL.LayoutRealm, now: Date): NotesLayoutFile | null {
  const pads: FilePad[] = [];
  const place = new Map<string, string>();
  for (const p of content.pads) {
    const views = p.sheets.flatMap((s) => viewById(ws, s) ?? []);
    if (!views.length) continue;
    place.set(p.id, String(pads.length));
    pads.push({
      sheets: views.map((v) => ({ kind: v.kind, name: v.name, ...(v.kind === 'kanban' ? { cols: cleanCols(v.cols) } : {}), ...(v.review ? { review: true as const } : {}) })),
      active: Math.max(0, views.findIndex((v) => v.id === p.active)),
    });
  }
  if (!pads.length) return null;
  const mapped = mapTrees(trees, place);
  return { format: LAYOUT_FORMAT, version: LAYOUT_VERSION, savedAt: now.toISOString(), realm, layout: { name, pads, ...(mapped ? { trees: mapped } : {}) } };
}

/** Datei-Inhalt eines eigenen Layouts (`ws` wie der Bereich ihn sieht, `realmWs`); null = ohne Pads. */
export function layoutToFile(ws: Workspace, desk: string, id: string, realm: NL.LayoutRealm, now = new Date()): NotesLayoutFile | null {
  const l = NL.notesLayoutsOf(ws, desk).list.find((x) => x.id === id);
  const c = NL.notesContentOf(ws, desk, id);
  return l && c ? toFile(ws, l.name, c, l.trees, realm, now) : null;
}

/** Datei-Inhalt eines mitgelieferten Layouts, mit den Standardnamen der Sheets. */
export function builtinToFile(ws: Workspace, which: NL.BuiltinNotes, name: string, key: string, realm: NL.LayoutRealm, now = new Date()): NotesLayoutFile | null {
  const b = NL.builtinContent({ ...ws, noteViews: [] }, which, newId);
  return toFile(b.ws, name, b.content, { [key]: b.tree }, realm, now);
}

/** Name für einen Dateinamen: nur Kleinbuchstaben, Ziffern und „-“. */
export function slugOf(name: string): string {
  return name
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40)
    .replace(/^-+|-+$/g, '');
}
/** Dateiname, z. B. „e-sources-notizen-layout-tagesplanung.json“. */
export function layoutFileName(name: string, realm: NL.LayoutRealm): string {
  const slug = slugOf(name);
  return `e-sources-${realm === 'tasks' ? 'aufgaben' : 'notizen'}-layout${slug ? `-${slug}` : ''}.json`;
}

// ---------------------------------------------------------------- Laden

export type LayoutRead = { ok: true; layout: FileLayout } | { ok: false; error: 'json' | 'format' | 'newer' | 'empty' | 'realm' };

/** Liest und prüft eine Datei; `realm` = Bereich, in dem geladen wird. */
export function readLayoutFile(text: string, realm: NL.LayoutRealm): LayoutRead {
  let d: unknown;
  try {
    d = JSON.parse(text);
  } catch {
    return { ok: false, error: 'json' };
  }
  if (!isObj(d) || d.format !== LAYOUT_FORMAT || !isObj(d.layout)) return { ok: false, error: 'format' };
  if (typeof d.version !== 'number' || d.version > LAYOUT_VERSION) return { ok: false, error: 'newer' };
  if ((d.realm === 'tasks' ? 'tasks' : 'notes') !== realm) return { ok: false, error: 'realm' };
  const l = d.layout;
  const pads: FilePad[] = [];
  const place = new Map<string, string>();
  (Array.isArray(l.pads) ? l.pads.slice(0, FILE_PADS_MAX) : []).forEach((p: unknown, i) => {
    if (!isObj(p) || !Array.isArray(p.sheets)) return;
    let active = 0;
    const sheets: FileSheet[] = [];
    p.sheets.slice(0, PAD_SHEETS_MAX).forEach((s: unknown, j) => {
      if (!isObj(s) || !KINDS.includes(s.kind as NoteViewKind)) return;
      const kind = s.kind as NoteViewKind;
      const cols = kind === 'kanban' ? cleanCols(s.cols) : [];
      if (j === p.active) active = sheets.length;
      sheets.push({ kind, name: clip(s.name), ...(cols.length ? { cols } : {}), ...(s.review === true ? { review: true } : {}) });
    });
    if (!sheets.length) return;
    place.set(String(i), String(pads.length));
    pads.push({ sheets, active });
  });
  if (!pads.length) return { ok: false, error: 'empty' };
  const raw = isObj(l.trees) ? Object.entries(l.trees).slice(0, TREES_MAX).filter((e): e is [string, T.Node] => KEY.test(e[0]) && T.isNode(e[1])) : [];
  const trees = mapTrees(Object.fromEntries(raw), place);
  return { ok: true, layout: { name: clip(l.name), pads, ...(trees ? { trees } : {}) } };
}

/** Freier Sheet-Name: „Einkauf“, „Einkauf 2“ …; ohne Namen der Standardname der Art. */
function freeSheetName(ws: Workspace, base: string): string {
  const taken = new Set(viewsOf(ws).map((v) => v.name.toLowerCase()));
  let name = base;
  for (let i = 2; name && taken.has(name.toLowerCase()); i++) name = `${base} ${i}`;
  return name;
}

/** Geladenes Layout mit neuen, leeren Sheets hinten anfügen; das aktive bleibt aktiv. Unverändert, wenn kein Platz ist. */
export function addLoadedLayout(ws: Workspace, desk: string, l: FileLayout, opts: { id: string; name: string; makeId?: () => string }): Workspace {
  const make = opts.makeId ?? newId;
  const d = NL.notesLayoutsOf(ws, desk);
  if (d.list.length >= NL.NOTES_LAYOUT_MAX || d.list.some((x) => x.id === opts.id)) return ws;
  let next = ws;
  const place = new Map<string, string>();
  const pads = l.pads.map((p, i): Omit<Pad, 'desk'> => {
    const sheets = p.sheets.map((s) => {
      const r = createView(next, s.kind, freeSheetName(next, s.name), { makeId: make });
      next = !s.cols && !s.review ? r.ws : {
        ...r.ws,
        noteViews: viewsOf(r.ws).map((v) => (v.id === r.id ? { ...v, ...(s.cols ? { cols: s.cols.map((c) => ({ id: make(), ids: [], ...c })) } : {}), ...(s.review ? { review: true } : {}) } : v)),
      };
      return r.id;
    });
    const id = make();
    place.set(String(i), id);
    return { id, sheets, active: sheets[p.active] ?? sheets[0] };
  });
  const trees = mapTrees(l.trees, place);
  return NL.withBoard(next, desk, { ...d, list: [...d.list, { id: opts.id, name: opts.name, saved: { pads }, ...(trees ? { trees } : {}) }] });
}

/**
 * A516: „Rückgängig“ nach dem Laden. Das Layout verschwindet mit seinen Sheets. Ein Sheet, in dem inzwischen etwas steht oder
 * das noch woanders liegt, bleibt in der Library, ebenso alles, was seit dem Laden dazukam.
 */
export function unloadLayout(ws: Workspace, desk: string, id: string): Workspace {
  const { ws: rest, deleted } = NL.deleteNotesLayout(ws, desk, id);
  if (!deleted) return ws;
  const stored = Object.values(rest.deskNotes ?? {}).flatMap((dn) => [dn.board, dn.tasks].flatMap((b) => b?.list ?? []));
  const used = new Set([
    ...[...(rest.pads ?? []), ...stored.flatMap((l) => l.saved?.pads ?? [])].flatMap((p) => p.sheets),
    ...rest.panels.flatMap((p) => p.tabs.flatMap((t) => t.view ?? [])),
  ]);
  return deleted.layout.saved.pads
    .flatMap((p) => p.sheets)
    .reduce((w, s) => (used.has(s) || !isEmptySheet(viewById(w, s)) ? w : (deleteView(w, s)?.ws ?? w)), rest);
}
