/**
 * F-158: Export und Import je Slot. Ein Slot samt Stack, Portalen, Tabs, Namen und Farben wird als
 * Datei gespeichert und auf einem anderen Gerät oder Desk als neuer Slot wieder geladen.
 *
 * Nicht in der Datei: die Library (Sources), Layouts und Bezüge auf Desks, Spaces oder Cases –
 * die gibt es auf dem anderen Gerät meist nicht. Kategorien der Portale reisen mit Namen, Farben
 * und Zeichen mit und werden beim Laden über den Namen zugeordnet (fehlt eine, wird sie angelegt).
 * A515: Zeigt ein Tab eine Notiz oder ein Sheet, gilt dieselbe Feldliste wie bei der Pad-Datei (`noteFile.ts`). Ältere
 * Dateien enthalten mehr und werden weiter ganz gelesen, damit aus einer eigenen Datei nichts verloren geht.
 */
import { sameUrlKey } from './bookmarks';
import { REST_TEXT as R } from './terms';
import { CATEGORY_ICONS } from './icons';
import { parsePanel } from './storage';
import { parseTint, setSlotTint } from './tint';
import type { ScreenSetup } from './screen';
import type { Category, Note, NoteView, PanelMeta, PortalSet, Tint, Workspace } from './types';
import { packNotes } from './noteFile';
import { deleteNote, deleteView, importNotes, parseNoteViews, parseNotes, viewById } from './notes';
import { STACK_MAX, TAB_MAX, addArea, canAddArea, newId, removePanel, renameArea, setArrangement, slotNameId, viewOf } from './workspace';

export const SLOT_FORMAT = 'e-sources-slot';
/**
 * Version 2: Notes mit Anordnungsbeziehungen EA/AA/EE/AE und neuen Feldern (F-206 v8, V66) – eine
 * ältere App lehnt die Datei ab, statt Vorgänger still zu verlieren. Version 1 wird gelesen.
 */
export const SLOT_VERSION = 2;

/** Kategorie, wie sie in der Datei steht (Id gilt nur innerhalb der Datei). */
export interface SlotCategory {
  id: string;
  name: string;
  tint?: Tint;
  icon?: string;
}

export interface SlotFile {
  format: typeof SLOT_FORMAT;
  version: number;
  savedAt: string;
  device: string;
  /** Name des Slots; fehlt = beim Laden gibt es den nächsten Standardnamen. */
  name?: string;
  /** Slot-Farben. */
  tint?: Tint;
  /** Portale in Reihenfolge des Stacks. */
  panels: PanelMeta[];
  /** Index des vorderen Portals. */
  front: number;
  categories: SlotCategory[];
  /** F-206: Notizen und Ansichten, auf die Tabs zeigen (samt Unter-Notizen); fehlt = keine. */
  notes?: Note[];
  noteViews?: NoteView[];
}

/** Felder, die nur auf diesem Gerät Sinn ergeben (Desk, Slot-Name, Space, Case, Merker des Entwickler-Modus, Ziel für Links). */
export function portable(p: PanelMeta): PanelMeta {
  const { win: _w, areaName: _a, set: _l, sphere: _s, scenario: _c, devKeep: _k, linkTo: _t, ...rest } = p;
  return rest;
}

/** Kategorien für eine Datei: nur die benutzten, mit Name, Farben und Zeichen (auch für Pads, A514). */
export function categoriesFor(ws: Workspace, ids: readonly (string | undefined)[]): SlotCategory[] {
  const used = new Set(ids);
  return ws.categories
    .filter((c) => used.has(c.id))
    .map((c) => ({ id: c.id, name: c.name, ...(c.tint ? { tint: c.tint } : {}), ...(c.icon ? { icon: c.icon } : {}) }));
}
/** Kategorien einer Datei prüfen. */
export function parseSlotCategories(v: unknown): SlotCategory[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((c): SlotCategory[] => {
    if (!c || typeof c !== 'object') return [];
    const x = c as Record<string, unknown>;
    if (typeof x.id !== 'string' || typeof x.name !== 'string' || !x.name.trim()) return [];
    const tint = parseTint(x.tint);
    const icon = typeof x.icon === 'string' && (CATEGORY_ICONS as readonly string[]).includes(x.icon) ? x.icon : undefined;
    return [{ id: x.id, name: x.name.trim(), ...(tint ? { tint } : {}), ...(icon ? { icon } : {}) }];
  });
}
/** Kategorien einer Datei über den Namen zuordnen, fehlende anlegen. */
export function mapCategories(ws: Workspace, list: readonly SlotCategory[], makeId: () => string): { categories: Category[]; map: Map<string, string> } {
  let categories = ws.categories;
  const map = new Map<string, string>();
  for (const c of list) {
    const hit = categories.find((x) => x.name.toLowerCase() === c.name.toLowerCase());
    if (hit) map.set(c.id, hit.id);
    else {
      const made: Category = { id: makeId(), name: c.name, ...(c.tint ? { tint: c.tint } : {}), ...(c.icon ? { icon: c.icon } : {}) };
      categories = [...categories, made];
      map.set(c.id, made.id);
    }
  }
  return { categories, map };
}

/** Portale mit dem, was ihre Tabs zeigen, für eine Datei (Slot, seit A516 auch Desk-Layout). */
export function packPanels(ws: Workspace, panels: readonly PanelMeta[]): Pick<SlotFile, 'panels' | 'categories' | 'notes' | 'noteViews'> {
  const tabs = panels.flatMap((p) => p.tabs);
  const shown = [...new Set(tabs.flatMap((t) => t.view ?? []))].flatMap((id) => viewById(ws, id) ?? []);
  const { notes, views, noteIds, viewIds } = packNotes(ws, shown, tabs.flatMap((t) => t.note ?? []));
  // Tabs zeigen in der Datei auf die Kennungen der Datei; was nicht mitkommt, wird ein leerer Tab
  const tabToFile = ({ note, view, ...t }: PanelMeta['tabs'][number]) => ({
    ...t,
    ...(note && noteIds.has(note) ? { note: noteIds.get(note)! } : {}),
    ...(view && viewIds.has(view) ? { view: viewIds.get(view)! } : {}),
  });
  const used = [...panels, ...notes, ...views].map((x) => x.category).filter((c): c is string => !!c);
  return {
    panels: panels.map((p) => ({ ...portable(p), tabs: p.tabs.map(tabToFile) })),
    categories: categoriesFor(ws, used),
    ...(notes.length ? { notes } : {}),
    ...(views.length ? { noteViews: views } : {}),
  };
}
/** Gegenstück beim Laden: neue Ids für Portale, Tabs, Notizen und Sheets, Kategorien über den Namen. Die Portale sind noch nicht eingesetzt. */
export function unpackPanels(ws: Workspace, file: Pick<SlotFile, 'panels' | 'categories' | 'notes' | 'noteViews'>, makeId: () => string): { ws: Workspace; panels: PanelMeta[]; notes: string[]; views: string[] } {
  const { categories, map: catMap } = mapCategories(ws, file.categories, makeId);
  // F-206: Notizen und Ansichten mit neuen Ids; Tabs zeigen danach auf die neuen
  const moved = importNotes({ ...ws, categories }, file.notes ?? [], file.noteViews ?? [], catMap, makeId);
  const panels = file.panels.map((p) => {
    const tabIds = new Map(p.tabs.map((t) => [t.id, makeId()]));
    const out: PanelMeta = {
      ...p,
      id: makeId(),
      tabs: p.tabs.map((t) => {
        const out = { ...t, id: tabIds.get(t.id)! };
        if (t.note) {
          const n = moved.noteIds.get(t.note);
          if (n) out.note = n;
          else delete out.note;
        }
        if (t.view) {
          const v = moved.viewIds.get(t.view);
          if (v) out.view = v;
          else delete out.view;
        }
        return out;
      }),
      activeTab: tabIds.get(p.activeTab) ?? tabIds.get(p.tabs[0].id)!,
    };
    if (p.category) {
      const mapped = catMap.get(p.category);
      if (mapped) out.category = mapped;
      else delete out.category; // Kategorie fehlt in der Datei → wird beim nächsten Laden einer Seite erfragt
    }
    return out;
  });
  return { ws: moved.ws, panels, notes: [...moved.noteIds.values()], views: [...moved.viewIds.values()] };
}

/** Datei-Inhalt für die Portale `ids` (Reihenfolge des Stacks), vorn `front`. */
export function slotToFile(ws: Workspace, ids: string[], front: string, device: string, now = new Date()): SlotFile | null {
  const byId = new Map(ws.panels.map((p) => [p.id, p]));
  const panels = ids.map((id) => byId.get(id)).filter((p): p is PanelMeta => !!p);
  if (panels.length === 0) return null;
  const nameId = slotNameId(ws, ids, front);
  const entry = ws.areaNames.find((a) => a.id === nameId);
  const pack = packPanels(ws, panels);
  return {
    format: SLOT_FORMAT,
    version: SLOT_VERSION,
    savedAt: now.toISOString(),
    device,
    ...(entry?.name ? { name: entry.name } : {}),
    ...(entry?.tint ? { tint: entry.tint } : {}),
    ...pack,
    front: Math.max(0, panels.findIndex((p) => p.id === front)),
  };
}

/** Dateiname aus dem Slot-Namen, z. B. „e-sources-slot-recherche.json“. */
export function slotFileName(name: string | undefined): string {
  const slug = (name ?? '')
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `e-sources-slot${slug ? `-${slug}` : ''}.json`;
}

export type SlotRead = { ok: true; file: SlotFile } | { ok: false; error: string; desks?: boolean };

/** True, wenn der Text wie eine Slot-Datei aussieht (für „Aus Datei laden …“). */
export function isSlotFile(text: string): boolean {
  try {
    const d = JSON.parse(text);
    return !!d && typeof d === 'object' && d.format === SLOT_FORMAT;
  } catch {
    return false;
  }
}

/** Liest und prüft eine Slot-Datei. `desks` = es ist eine Datei mit allen Desks. */
export function readSlotFile(text: string): SlotRead {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: R.slotNoJson };
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, error: R.slotNone };
  const d = data as Record<string, unknown>;
  if (d.format === 'e-sources-arbeitsflaeche')
    return { ok: false, desks: true, error: R.slotIsDesks };
  if (d.format !== SLOT_FORMAT) return { ok: false, error: R.slotNotOurs };
  if (typeof d.version !== 'number' || d.version > SLOT_VERSION)
    return { ok: false, error: R.newerFile };
  const raw = Array.isArray(d.panels) ? d.panels.map(parsePanel).filter((p): p is PanelMeta => !!p) : [];
  if (raw.length === 0) return { ok: false, error: R.slotNoPortal };
  const panels = raw.slice(0, STACK_MAX).map((p) => {
    const tabs = p.tabs.slice(0, TAB_MAX);
    return portable({ ...p, tabs, activeTab: tabs.some((t) => t.id === p.activeTab) ? p.activeTab : tabs[0].id });
  });
  const categories = parseSlotCategories(d.categories);
  const front = typeof d.front === 'number' && d.front >= 0 && d.front < panels.length ? Math.floor(d.front) : 0;
  const tint = parseTint(d.tint);
  const fileCats = new Set(categories.map((c) => c.id));
  const notes = parseNotes(d.notes, fileCats);
  const noteViews = parseNoteViews(d.noteViews, new Set(notes.map((n) => n.id)), fileCats);
  return {
    ok: true,
    file: {
      format: SLOT_FORMAT,
      version: d.version,
      savedAt: typeof d.savedAt === 'string' ? d.savedAt : '',
      device: typeof d.device === 'string' ? d.device : 'unbekanntes Gerät',
      ...(typeof d.name === 'string' && d.name.trim() ? { name: d.name.trim() } : {}),
      ...(tint ? { tint } : {}),
      panels,
      front,
      categories,
      ...(notes.length ? { notes } : {}),
      ...(noteViews.length ? { noteViews } : {}),
    },
  };
}

/** Für „Rückgängig“ nach dem Laden: was dazukam, und die benannten Portale von vorher. */
export interface SlotUndo {
  panels: string[];
  notes: string[];
  views: string[];
  sets: PortalSet[];
}
/** Was die Oberfläche nach dem Laden braucht: Slot, Name und „Rückgängig“ – oder der Grund, warum es nicht ging. */
export type SlotLoaded = { area: string; name: string; undo: SlotUndo } | { error: string };
export type SlotImport = { ok: true; ws: Workspace; front: string; area: string; name: string; undo: SlotUndo } | { ok: false; reason: 'full' };

/**
 * Legt die Portale der Datei als neuen Slot rechts an (wie „+ NewSlot“). Neue Ids für Portale und
 * Tabs, damit dieselbe Datei mehrmals geladen werden kann. Gibt es den Slot-Namen schon, bekommt
 * der neue eine Nummer dahinter.
 */
export function importSlot(ws: Workspace, setup: ScreenSetup, file: SlotFile, makeId: () => string = newId): SlotImport {
  if (!canAddArea(ws, setup)) return { ok: false, reason: 'full' };
  const got = unpackPanels(ws, file, makeId);
  const panels = got.panels.map((p) => (setup.win ? { ...p, win: setup.win } : p));
  // Neuer Slot mit leerem Portal, das dann durch die Portale der Datei ersetzt wird
  const added = addArea(got.ws, setup, 'right');
  const known = new Set(ws.panels.map((p) => p.id));
  const blank = added.panels.find((p) => !known.has(p.id));
  const arr = viewOf(added, setup).arrangement;
  const areaId = blank && arr ? Object.keys(arr.areas).find((k) => arr.areas[k].panels.includes(blank.id)) : undefined;
  if (!blank || !arr || !areaId) return { ok: false, reason: 'full' };
  const front = panels[file.front]?.id ?? panels[0].id;
  let next: Workspace = {
    ...added,
    panels: [...added.panels.filter((p) => p.id !== blank.id), ...panels],
    nextNumber: ws.nextNumber, // das leere Portal zählt nicht
  };
  next = setArrangement(next, setup, { ...arr, areas: { ...arr.areas, [areaId]: { id: areaId, panels: panels.map((p) => p.id), front } } });
  // Name: aus der Datei, bei Gleichstand mit Nummer; ohne Namen in der Datei der nächste Standardname
  const taken = new Set(next.areaNames.map((a) => a.name.toLowerCase()));
  let name = file.name;
  if (name && taken.has(name.toLowerCase())) {
    let n = 2;
    while (taken.has(`${name} ${n}`.toLowerCase())) n++;
    name = `${name} ${n}`;
  }
  if (name) next = renameArea(next, setup, areaId, name);
  if (file.tint) next = setSlotTint(next, setup, areaId, { frame: file.tint.frame ?? null, accent: file.tint.accent ?? null });
  const nameId = slotNameId(next, panels.map((p) => p.id), front);
  const label = next.areaNames.find((a) => a.id === nameId)?.name ?? name ?? '';
  const undo: SlotUndo = { panels: panels.map((p) => p.id), notes: got.notes, views: got.views, sets: ws.portalSets ?? [] };
  return { ok: true, ws: next, front, area: areaId, name: label, undo };
}

/**
 * A515: „Rückgängig“ nach dem Laden. Portale, Notizen und Sheets der Datei verschwinden, auch die benannten Portale, die erst
 * durch das Laden entstanden; schon vorhandene verlieren nur die Seiten aus der Datei. Alles andere bleibt, wie es inzwischen
 * ist. Angelegte Kategorien bleiben (wie beim Pad).
 */
export function unloadSlot(ws: Workspace, undo: SlotUndo): Workspace {
  const mine = ws.panels.filter((p) => undo.panels.includes(p.id));
  let next = ws;
  for (const p of mine) next = removePanel(next, p.id);
  for (const id of undo.views) next = deleteView(next, id)?.ws ?? next;
  for (const id of undo.notes) next = deleteNote(next, id)?.ws ?? next;
  const touched = new Set(mine.flatMap((p) => p.set || []));
  if (!touched.size || !next.portalSets) return next;
  const before = new Map(undo.sets.map((s) => [s.id, s]));
  const pages = new Set(mine.flatMap((p) => p.tabs.flatMap((t) => (t.url ? [sameUrlKey(t.url)] : []))));
  const sets = next.portalSets.flatMap((s): PortalSet[] => {
    if (!touched.has(s.id)) return [s];
    const old = before.get(s.id);
    const live = next.panels.filter((p) => p.set === s.id);
    if (!old && !live.length) return [];
    const keep = new Set([...(old?.seen ?? []), ...live.flatMap((p) => p.tabs.flatMap((t) => t.url ?? []))].map(sameUrlKey));
    const seen = (s.seen ?? []).filter((u) => !pages.has(sameUrlKey(u)) || keep.has(sameUrlKey(u)));
    if (seen.length === (s.seen ?? []).length) return [s];
    const { seen: _s, ...rest } = s;
    return [seen.length ? { ...rest, seen } : rest];
  });
  const { portalSets: _p, ...rest } = next;
  return sets.length ? { ...rest, portalSets: sets } : rest;
}
