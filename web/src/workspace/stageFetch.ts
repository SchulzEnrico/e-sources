/**
 * F-207 Stufe 2, M9 (V203, Doc „V202 – Main Stage auf allen Desks“): „Hierher holen“ – die Stage „auf allen Desks“
 * samt ihrem Slot aus dem Heimat-Desk in diesen Desk holen. Hier wird sie zur Stage „auf allen Desks“, an derselben
 * Seite mit demselben Anteil; der Heimat-Desk hat danach keine Stage mehr. Die eigene Stage dieses Desks (falls es eine
 * gab, sie ruhte) löst sie ab. Geht es nicht (kein freier Slot), bleibt alles.
 */
import type { ScreenSetup } from './screen';
import * as St from './stage';
import * as T from './tree';
import type { Workspace } from './types';
import { moveToWindow } from './windows';
import { DEFAULT_MIN, NEW_AREA, areaIn, setArrangement, tryPlace, viewOf } from './workspace';

/** Für „Rückgängig“: Portale, Anordnungen und Stages wie vorher. */
export interface StageFetchUndo {
  panels: Workspace['panels'];
  areaNames: Workspace['areaNames'];
  layouts: Workspace['layouts'];
  deskNotes: Workspace['deskNotes'];
  windows: Workspace['windows'];
}

export type StageFetch =
  | { ok: true; ws: Workspace; undo: StageFetchUndo; area: string; home: string; replaced?: string; count: number }
  | { ok: false; why: 'none' | 'full' };

/** Portale der Stage im Heimat-Desk (vorderstes zuerst). `prefer` = Layout-Schlüssel des Heimat-Desks. */
export function stagePanels(ws: Workspace, home: string, area: string, prefer?: string): string[] {
  const winOf = (k: string) => (k.includes('/') ? k.slice(0, k.indexOf('/')) : '');
  const keys = [...(prefer ? [prefer] : []), ...Object.keys(ws.layouts)];
  for (const k of keys) {
    if (winOf(k) !== home) continue;
    const a = ws.layouts[k]?.areas[area];
    if (!a) continue;
    const ids = a.panels.filter((id) => ws.panels.some((p) => p.id === id && (p.win ?? '') === home));
    if (!ids.length) continue;
    return a.panels.includes(a.front) && ids.includes(a.front) ? [a.front, ...ids.filter((x) => x !== a.front)] : ids;
  }
  return [];
}

/**
 * M9: Stage „auf allen Desks“ in diesen Desk holen. `dest` = Einstellung dieses Desks, `prefer` = Layout-Schlüssel
 * des Heimat-Desks (für die richtige Anordnung).
 */
export function fetchStage(ws: Workspace, dest: ScreenSetup, prefer?: string): StageFetch {
  const here = dest.win ?? '';
  const g = St.globalStage(ws);
  if (!g || g.home === here) return { ok: false, why: 'none' };
  const ids = stagePanels(ws, g.home, g.stage.area, prefer);
  if (!ids.length) return { ok: false, why: 'none' };
  const undo: StageFetchUndo = { panels: ws.panels, areaNames: ws.areaNames, layouts: ws.layouts, deskNotes: ws.deskNotes, windows: ws.windows };
  const moved = moveToWindow(ws, ids, here);
  if (moved === ws) return { ok: false, why: 'none' };
  const empty = viewOf(ws, dest).slots.length === 0;
  const placed = empty ? moved : tryPlace(moved, dest, ids, NEW_AREA, true);
  if (!placed) return { ok: false, why: 'full' };
  // der Slot behält seinen Namen (tryPlace löst ihn bei einer neuen Area)
  const names = new Map(ws.panels.filter((p) => ids.includes(p.id) && p.areaName).map((p) => [p.id, p.areaName!]));
  let out: Workspace = placed;
  if (names.size) {
    const panels = placed.panels.map((p) => (names.has(p.id) ? { ...p, areaName: names.get(p.id) } : p));
    const keep = new Set([...names.values()]);
    const back = [...placed.areaNames.filter((a) => !keep.has(a.id)), ...ws.areaNames.filter((a) => keep.has(a.id))];
    const used = new Set(panels.map((p) => p.areaName).filter(Boolean));
    out = { ...placed, panels, areaNames: back.filter((a) => used.has(a.id)) };
  }
  let v = viewOf(out, dest);
  const area = areaIn(v.arrangement, ids[0]);
  if (!area || !v.arrangement) return { ok: false, why: 'full' };
  // an dieselbe Seite mit demselben Anteil wie bisher auf allen Desks (M2)
  const share = g.stage.share ?? { side: 'left' as const, f: 0.6 };
  const others = T.removeLeaf(v.arrangement.tree, area);
  if (others) {
    let tree = T.addAtSide(others, area, share.side);
    const wide = share.side === 'left' || share.side === 'right';
    tree = T.setLeafSize(tree, area, wide ? share.f : null, wide ? null : share.f, DEFAULT_MIN);
    out = setArrangement(out, dest, { ...v.arrangement, tree });
    v = viewOf(out, dest);
  }
  // Stage umziehen: hier „auf allen Desks“ (fest, Mindestgröße, Insides bleiben Wahl des Anwenders), dort keine mehr
  const replaced = St.stageOf(out, here) ? here : undefined;
  const { area: _old, ...keep } = g.stage;
  out = St.restoreStage(out, g.home, undefined);
  out = St.restoreStage(out, here, { ...keep, area, allDesks: true, share });
  return { ok: true, ws: out, undo, area, home: g.home, replaced, count: ids.length };
}

/** Rückgängig zu `fetchStage`. */
export function restoreFetch(ws: Workspace, undo: StageFetchUndo): Workspace {
  const out: Workspace = { ...ws, panels: undo.panels, areaNames: undo.areaNames, layouts: undo.layouts, windows: undo.windows, deskNotes: undo.deskNotes };
  if (!undo.deskNotes) delete out.deskNotes;
  return out;
}
