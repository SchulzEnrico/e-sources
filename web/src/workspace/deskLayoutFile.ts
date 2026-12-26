/**
 * A516 (F-51, NF-08): Desk-Layout als Datei speichern und laden – wie Notizen-Layouts und Board-Vorlagen.
 *
 * In der Datei: Name, Portale mit Tabs, Namen und Farben, die Anordnung je Bildschirm-Einstellung und die Slot-Namen. Für Notizen
 * und Sheets in Tabs gilt dieselbe Feldliste wie bei Slot und Pad (`noteFile.ts`). Nie dabei: Desk, Space, Case und benannte
 * Portale. Laden legt ein weiteres Layout an, der Desk bleibt bis zum Wechsel, wie er ist.
 */
import * as DL from './deskLayouts';
import { isSetLink } from './linkTo';
import { deleteNote, deleteView, parseNoteViews, parseNotes } from './notes';
import { slugOf } from './notesLayoutFile';
import { type SlotFile, packPanels, parseSlotCategories, portable, unpackPanels } from './slotFile';
import { parseDeskLayouts } from './storage';
import type { Arrangement, PanelMeta, Workspace } from './types';
import { TAB_MAX, newId } from './workspace';

export const DESK_LAYOUT_FORMAT = 'e-sources-desk-layout';
export const DESK_LAYOUT_VERSION = 1;
const NAME_MAX = 40;
/** Mehr zeigt kein Desk; schützt vor fremden Dateien. */
export const FILE_PORTALS_MAX = 120;

export interface DeskLayoutFile extends Pick<SlotFile, 'categories' | 'notes' | 'noteViews'> {
  format: typeof DESK_LAYOUT_FORMAT;
  version: number;
  savedAt: string;
  name: string;
  content: DL.LayoutContent;
}

/** Kennungen der Portale und Slot-Namen umschreiben; was auf ein fremdes Portal zeigt, fällt weg. */
function rename(c: DL.LayoutContent, pid: ReadonlyMap<string, string>, nid: ReadonlyMap<string, string>): DL.LayoutContent {
  const arr = (a: Arrangement): Arrangement => ({
    tree: a.tree,
    areas: Object.fromEntries(
      Object.entries(a.areas).map(([k, ar]) => {
        const panels = ar.panels.flatMap((x) => pid.get(x) ?? []);
        return [k, { ...ar, panels, front: pid.get(ar.front) ?? panels[0] ?? '' }];
      }),
    ),
    ...(a.dock ? { dock: a.dock.flatMap((x) => pid.get(x) ?? []) } : {}),
  });
  const rec = (r: Record<string, Arrangement>) => Object.fromEntries(Object.entries(r).filter(([k]) => !k.includes('/')).map(([k, a]) => [k, arr(a)]));
  const panels = c.panels.map((p): PanelMeta => {
    const { linkTo, areaName, ...rest } = p;
    const to = linkTo && pid.get(linkTo);
    const slot = areaName && nid.get(areaName);
    const tabs = p.tabs.map(({ inspect, ...t }) => ({ ...t, ...(inspect && pid.has(inspect) ? { inspect: pid.get(inspect)! } : {}) }));
    return { ...rest, id: pid.get(p.id)!, tabs, ...(to ? { linkTo: to } : {}), ...(slot ? { areaName: slot } : {}) };
  });
  return { panels, layouts: rec(c.layouts), preferred: rec(c.preferred), areaNames: c.areaNames.flatMap((a) => (nid.has(a.id) ? [{ ...a, id: nid.get(a.id)! }] : [])) };
}
const numbered = (ids: readonly string[], letter: string) => new Map(ids.map((id, i) => [id, `${letter}${i + 1}`]));

/** Datei-Inhalt eines Layouts, aktiv oder nicht; null = ohne Portale. */
export function deskLayoutToFile(ws: Workspace, win: string, id: string, now = new Date()): DeskLayoutFile | null {
  const l = DL.layoutsOf(ws, win).list.find((x) => x.id === id);
  const c = DL.contentOf(ws, win, id);
  if (!l || !c?.panels.length) return null;
  const { panels, ...pack } = packPanels(ws, c.panels);
  // Verknüpfte und benannte Portale: in der Datei zählt nur ein Ziel, das selbst mitkommt
  const goal = (to?: string) => (isSetLink(to) ? c.panels.find((p) => p.set === to.slice(4))?.id : to);
  const full = panels.map((p, i): PanelMeta => {
    const { linkTo, areaName } = c.panels[i];
    const to = goal(linkTo);
    return { ...p, ...(to ? { linkTo: to } : {}), ...(areaName ? { areaName } : {}) };
  });
  const areaNames = c.areaNames.map((a) => ({ id: a.id, name: a.name, ...(a.tint ? { tint: a.tint } : {}) }));
  const content = rename({ ...c, panels: full, areaNames }, numbered(full.map((p) => p.id), 'p'), numbered(areaNames.map((a) => a.id), 'n'));
  return { format: DESK_LAYOUT_FORMAT, version: DESK_LAYOUT_VERSION, savedAt: now.toISOString(), name: l.name, content, ...pack };
}

/** Dateiname, z. B. „e-sources-desk-layout-recherche.json“. */
export function deskLayoutFileName(name: string): string {
  const slug = slugOf(name);
  return `e-sources-desk-layout${slug ? `-${slug}` : ''}.json`;
}

export type DeskLayoutRead = { ok: true; file: DeskLayoutFile } | { ok: false; error: 'json' | 'format' | 'newer' | 'empty' };

/** Liest und prüft eine Datei. */
export function readDeskLayoutFile(text: string): DeskLayoutRead {
  let d: Record<string, unknown> | null;
  try {
    d = JSON.parse(text) as Record<string, unknown> | null;
  } catch {
    return { ok: false, error: 'json' };
  }
  if (!d || typeof d !== 'object' || d.format !== DESK_LAYOUT_FORMAT) return { ok: false, error: 'format' };
  if (typeof d.version !== 'number' || d.version > DESK_LAYOUT_VERSION) return { ok: false, error: 'newer' };
  // dieselbe Prüfung wie beim Start von E-Sources
  const c = parseDeskLayouts({ '': { active: 'a', list: [{ id: 'a', name: 'a' }, { id: 'b', name: 'b', saved: d.content }] } }, new Set())?.['']?.list[1].saved;
  if (!c) return { ok: false, error: 'empty' };
  const seen = new Set<string>();
  const panels = c.panels
    .filter((p) => !seen.has(p.id) && !!seen.add(p.id))
    .slice(0, FILE_PORTALS_MAX)
    .map((p): PanelMeta => {
      const tabs = p.tabs.slice(0, TAB_MAX);
      return { ...portable(p), tabs, activeTab: tabs.some((t) => t.id === p.activeTab) ? p.activeTab : tabs[0].id, ...(p.linkTo ? { linkTo: p.linkTo } : {}), ...(p.areaName ? { areaName: p.areaName } : {}) };
    });
  const categories = parseSlotCategories(d.categories);
  const cats = new Set(categories.map((x) => x.id));
  const notes = parseNotes(d.notes, cats);
  const noteViews = parseNoteViews(d.noteViews, new Set(notes.map((n) => n.id)), cats);
  return {
    ok: true,
    file: {
      format: DESK_LAYOUT_FORMAT,
      version: d.version,
      savedAt: typeof d.savedAt === 'string' ? d.savedAt : '',
      name: typeof d.name === 'string' ? d.name.trim().slice(0, NAME_MAX) : '',
      content: { ...c, panels },
      categories,
      ...(notes.length ? { notes } : {}),
      ...(noteViews.length ? { noteViews } : {}),
    },
  };
}

/** Für „Rückgängig“ nach dem Laden. */
export interface DeskLayoutUndo {
  win: string;
  id: string;
  notes: string[];
  views: string[];
}

/** Layout der Datei hinten anfügen, das aktive bleibt aktiv; null = kein Platz für ein weiteres. */
export function loadDeskLayout(ws: Workspace, win: string, file: DeskLayoutFile, makeId: () => string = newId): { ws: Workspace; name: string; undo: DeskLayoutUndo } | null {
  const d = DL.layoutsOf(ws, win);
  if (d.list.length >= DL.LAYOUT_MAX) return null;
  const got = unpackPanels(ws, { ...file, panels: file.content.panels }, makeId);
  // `unpackPanels` vergibt die neuen Kennungen, die übrigen Verweise ziehen hier nach
  const pid = new Map(file.content.panels.map((p, i) => [p.id, got.panels[i].id]));
  const nid = new Map(file.content.areaNames.map((a) => [a.id, makeId()]));
  const c = rename({ ...file.content, panels: got.panels.map((p, i) => ({ ...p, id: file.content.panels[i].id })) }, pid, nid);
  const name = !file.name ? DL.freeName(d) : d.list.some((l) => l.name === file.name) ? DL.freeName(d, file.name) : file.name;
  const id = makeId();
  const next = { ...got.ws, deskLayouts: { ...got.ws.deskLayouts, [win]: { active: d.active, list: [...d.list, { id, name, saved: c }] } } };
  return { ws: next, name, undo: { win, id, notes: got.notes, views: got.views } };
}

/** „Rückgängig“: das Layout verschwindet mit den Notizen und Sheets aus der Datei. Angelegte Kategorien bleiben, wie bei Slot und Pad. */
export function unloadDeskLayout(ws: Workspace, u: DeskLayoutUndo): Workspace {
  const { ws: rest, deleted } = DL.deleteLayout(ws, u.win, u.id);
  if (!deleted) return ws;
  let next = rest;
  for (const id of u.views) next = deleteView(next, id)?.ws ?? next;
  for (const id of u.notes) next = deleteNote(next, id)?.ws ?? next;
  return next;
}
