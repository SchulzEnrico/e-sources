import { type DeskDropUndo, dockAt, dropOnDesk, undoDeskDrop } from './deskDrag';
import { type ScreenSetup, layoutKey } from './screen';
import type * as T from './tree';
import type { PanelMeta, Tab, Workspace } from './types';
import { TAB_MAX, areaIn, closeTab, dropSlot, newPanel, viewOf } from './workspace';

/** A485 (F-286, Schritt 4, Z5): Tab in ein anderes Portal oder als eigenes Portal, im selben und im anderen Desk. */
export type TabAt = { kind: 'bar'; panel: string; index: number } | { kind: 'edge'; target: string; zone: T.Zone };
export interface TabRef {
  panel: string;
  id: string;
}
export type TabDropUndo = DeskDropUndo & { panels: PanelMeta[]; made: string[] };

/** Ganz leerer Tab: „Neuer Tab“ ohne Inhalt. */
export const blankTab = (t: Tab): boolean => !t.url && !t.note && !t.view && !t.project && !t.doc && !t.folder && !t.inspect;
/** Portal, das nur aus einem leeren Tab besteht – ein Tab von außen nimmt dessen Platz ein. */
export const blankPanel = (p: PanelMeta): boolean => p.tabs.length === 1 && blankTab(p.tabs[0]);
export const tabRoom = (p: PanelMeta): boolean => blankPanel(p) || p.tabs.length < TAB_MAX;

/**
 * Ablegen. null = geht nicht. Der letzte Tab eines Portals lässt es leer zurück (wie „Tab schließen“); an den Rand gezogen
 * wandert dann das ganze Portal mit seinem Namen und seinen Farben. `id` = Kennung für ein neues Portal, vom Aufrufer.
 */
export function dropTab(ws: Workspace, tab: TabRef, from: ScreenSetup, to: ScreenSetup, at: TabAt, id: string): { ws: Workspace; undo: TabDropUndo; panel: string } | null {
  const a = from.win ?? '';
  const b = to.win ?? '';
  // A487: Ein Gast-Portal (Main Stage auf allen Desks) steht hier, gehört aber zu seinem Desk – darum ohne Blick auf `win`
  const src = ws.panels.find((p) => p.id === tab.panel);
  const t = src?.tabs.find((x) => x.id === tab.id);
  if (!src || !t || t.inspect) return null;
  const undo: TabDropUndo = {
    wins: {},
    panels: [src],
    made: [],
    layouts: [...new Set([layoutKey(from), layoutKey(to)])].map((key) => ({ key, arr: ws.layouts[key] ?? null })),
  };
  if (at.kind === 'bar') {
    const dest = ws.panels.find((p) => p.id === at.panel);
    if (!dest || dest === src || !tabRoom(dest) || blankTab(t)) return null;
    undo.panels.push(dest);
    const tabs = blankPanel(dest) ? [] : [...dest.tabs];
    tabs.splice(Math.max(0, Math.min(at.index, tabs.length)), 0, t);
    const left = closeTab(ws, src.id, t.id);
    return { ws: { ...left, panels: left.panels.map((p) => (p.id === dest.id ? { ...p, tabs, activeTab: t.id } : p)) }, undo, panel: dest.id };
  }
  if (at.zone === 'center') return null;
  if (src.tabs.length === 1) {
    if ((src.win ?? '') !== a) return null; // einziger Tab eines Gast-Portals: das Portal bleibt in seinem Desk
    if (a !== b) {
      const r = dropOnDesk(ws, { ids: [src.id], whole: false }, from, to, at.target, at.zone, id);
      return r && { ws: r.ws, undo: { ...r.undo, panels: [src], made: r.undo.blank ? [r.undo.blank] : [] }, panel: src.id };
    }
    const arr = viewOf(ws, to).arrangement;
    const own = areaIn(arr, src.id);
    if (!arr || !own) return null;
    if (arr.areas[own].panels.length === 1) {
      const next = at.target === own ? ws : dropSlot(ws, to, own, at.target, at.zone);
      return next === ws ? null : { ws: next, undo, panel: src.id };
    }
    const next = dockAt(ws, to, [src.id], at.target, at.zone);
    return next && { ws: next, undo, panel: src.id };
  }
  const { win: _w, ...made } = newPanel(`Portal ${ws.nextNumber}`) as PanelMeta;
  const meta: PanelMeta = { ...made, id, tabs: [t], activeTab: t.id, ...(b ? { win: b } : {}), ...(src.sphere !== undefined ? { sphere: src.sphere } : {}) };
  const left = closeTab(ws, src.id, t.id);
  const next = dockAt({ ...left, panels: [...left.panels, meta], nextNumber: ws.nextNumber + 1 }, to, [id], at.target, at.zone);
  undo.made.push(id);
  return next && { ws: next, undo, panel: id };
}

/** „Rückgängig“: beide Portale und beide Anordnungen wie vorher, das neue Portal ist wieder weg. */
export function undoTabDrop(ws: Workspace, u: TabDropUndo): Workspace {
  const old = new Map(u.panels.map((p) => [p.id, p]));
  const gone = new Set(u.made);
  return undoDeskDrop({ ...ws, panels: ws.panels.filter((p) => !gone.has(p.id)).map((p) => old.get(p.id) ?? p) }, { ...u, blank: undefined });
}

/** Einfügestelle aus den Mitten der sichtbaren Reiter; im eigenen Portal zählt der gezogene Reiter nicht mit. */
export const tabIndex = (mids: readonly number[], x: number, own = -1): number => {
  const i = mids.filter((m) => m < x).length;
  return own >= 0 && i > own ? i - 1 : i;
};
