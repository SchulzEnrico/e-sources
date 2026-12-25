import type { Hit, DragWhat } from './deskDragTypes';
import { type ScreenSetup, layoutKey } from './screen';
import * as T from './tree';
import type { Arrangement, Workspace } from './types';
import { moveToWindow } from './windows';
import { NEW_AREA, STACK_MAX, areaIn, ensureAreaNames, newPanel, setArrangement, tryPlace, viewOf } from './workspace';

/**
 * A484 (F-286): Zwischen Desks ziehen. Entscheidungen Z1–Z7 (Enrico 23.12.2026, Doc „A484 – Zwischen Desks ziehen“).
 * Hier stehen nur die Regeln ohne Browser: Was ändert ein Loslassen im anderen Desk, und wie geht es zurück?
 */

/** Stand vor dem Loslassen, für „Rückgängig“. */
export interface DeskDropUndo {
  wins: Record<string, string>;
  layouts: { key: string; arr: Arrangement | null }[];
  /** Z3: leeres Portal, das den alten Desk offen hält. */
  blank?: string;
}
export interface DeskDropResult {
  ws: Workspace;
  undo: DeskDropUndo;
}

const setWins = (ws: Workspace, wins: Record<string, string>): Workspace => ({
  ...ws,
  panels: ws.panels.map((p) => {
    const to = wins[p.id];
    if (to === undefined || (p.win ?? '') === to) return p;
    const { win: _old, ...rest } = p;
    return to ? { ...rest, win: to } : rest;
  }),
});

/**
 * Slot oder Portal aus dem Desk `from` im Desk `to` ablegen. null = geht nicht (dann bleibt alles).
 * Z2: ganzer Slot auf die Mitte = tauschen, einzelnes Portal aus einem Stack = stapeln; am Rand = andocken.
 * Z3: Der alte Desk bleibt mit einem leeren Portal offen, wenn sein letztes Portal geht. A485: `blank` = Kennung dafür, vom
 * Aufrufer: Oberfläche und Reducer rechnen beide, sonst meinte „Rückgängig“ ein anderes Portal und das leere blieb stehen.
 */
export function dropOnDesk(ws: Workspace, what: Pick<DragWhat, 'ids' | 'whole'>, from: ScreenSetup, to: ScreenSetup, target: string, zone: T.Zone, blank?: string): DeskDropResult | null {
  const a = from.win ?? '';
  const b = to.win ?? '';
  const ids = what.ids.filter((id) => ws.panels.some((p) => p.id === id && (p.win ?? '') === a));
  if (a === b || !ids.length || ids.length !== what.ids.length) return null;
  const va = viewOf(ws, from).arrangement;
  const vb = viewOf(ws, to).arrangement;
  if (!va || !vb) return null;
  const undo: DeskDropUndo = {
    wins: Object.fromEntries(ids.map((id) => [id, a])),
    layouts: [
      { key: layoutKey(from), arr: ws.layouts[layoutKey(from)] ?? null },
      { key: layoutKey(to), arr: ws.layouts[layoutKey(to)] ?? null },
    ],
  };
  if (zone === 'center' && what.whole) {
    const sa = va.areas[areaIn(va, ids[0]) ?? ''];
    const sb = vb.areas[target];
    if (!sa || !sb || sa.panels.length !== ids.length) return null;
    for (const id of sb.panels) undo.wins[id] = b;
    const wins = Object.fromEntries([...ids.map((id) => [id, b]), ...sb.panels.map((id) => [id, a])]);
    let next = setWins(ws, wins);
    next = setArrangement(next, from, { ...va, areas: { ...va.areas, [sa.id]: { ...sa, panels: sb.panels, front: sb.front } } });
    next = setArrangement(next, to, { ...vb, areas: { ...vb.areas, [sb.id]: { ...sb, panels: sa.panels, front: sa.front } } });
    return { ws: ensureAreaNames(ensureAreaNames(next, from), to), undo };
  }
  let base = ws;
  if (ws.panels.filter((p) => (p.win ?? '') === a).length === ids.length) {
    const made = { ...newPanel(`Portal ${ws.nextNumber}`), ...(blank ? { id: blank } : {}) };
    undo.blank = made.id;
    base = { ...ws, panels: [...ws.panels, a ? { ...made, win: a } : made], nextNumber: ws.nextNumber + 1 };
  }
  const moved = moveToWindow(base, ids, b);
  // Die Anordnung im Ziel von vorher gilt; die neuen Portale stehen dort nur vorläufig.
  if (zone === 'center') {
    const next = target === T.AREA ? null : tryPlace(moved, to, ids, target, true);
    return next && { ws: next, undo };
  }
  const next = dockAt(moved, to, ids, target, zone);
  return next && { ws: next, undo };
}

/** Portale, die schon zu diesem Desk gehören, als eigenen Slot an den Rand von `target` legen. null = geht nicht. */
export function dockAt(ws: Workspace, to: ScreenSetup, ids: string[], target: string, zone: T.Zone): Workspace | null {
  const placed = tryPlace(ws, to, ids, NEW_AREA, true);
  if (!placed) return null;
  const arr = viewOf(placed, to).arrangement;
  const own = areaIn(arr, ids[0]);
  if (!arr || !own || own === target || (target !== T.AREA && !arr.areas[target])) return null;
  return setArrangement(placed, to, { ...arr, tree: T.drop(arr.tree, own, target, zone) });
}

/** „Rückgängig“: Portale und Anordnungen beider Desks wie vor dem Loslassen. Inzwischen geschlossene Portale bleiben zu. */
export function undoDeskDrop(ws: Workspace, u: DeskDropUndo): Workspace {
  let next = setWins(ws, u.wins);
  const blank = next.panels.find((p) => p.id === u.blank);
  if (blank && blank.tabs.every((t) => Object.keys(t).every((k) => k === 'id'))) next = { ...next, panels: next.panels.filter((p) => p.id !== u.blank) };
  const layouts = { ...next.layouts };
  for (const { key, arr } of u.layouts) {
    if (arr) layouts[key] = arr;
    else delete layouts[key];
  }
  return { ...next, layouts };
}

/** A524: Ist der Umzug schon zurückgenommen (über „Rückgängig“ in der Meldung)? Dann überspringt ⌘Z ihn. */
export const dropUndone = (ws: Workspace, u: DeskDropUndo): boolean =>
  ws.panels.every((p) => u.wins[p.id] === undefined || (p.win ?? '') === u.wins[p.id]) && u.layouts.every(({ key, arr }) => JSON.stringify(ws.layouts[key] ?? null) === JSON.stringify(arr));

/** Geht das Ablegen hier? Mit Grund für die Anzeige im Ziel. */
export function deskHit(ws: Workspace, what: Pick<DragWhat, 'ids' | 'whole'>, from: ScreenSetup, to: ScreenSetup, at: { target: string; zone: T.Zone } | null, fixed: string | null): Hit | null {
  if (!at) return null;
  if (at.zone === 'center' && what.whole && at.target === fixed) return { ...at, ok: false };
  return { ...at, ok: !!dropOnDesk(ws, what, from, to, at.target, at.zone) };
}

/** Umrechnung Bildschirm → Fenster. `rel` = Abstand der Seite zur Fensterecke, zuletzt an einem Mausereignis gemessen. */
export interface PageFrame {
  screenX: number;
  screenY: number;
  outerWidth: number;
  outerHeight: number;
  innerWidth: number;
  innerHeight: number;
}
export const zoomOf = (f: PageFrame): number => {
  const z = f.outerWidth / f.innerWidth;
  return Math.abs(z - 1) < 0.03 ? 1 : z;
};
export function toPage(f: PageFrame, sx: number, sy: number, rel?: { x: number; y: number } | null): { x: number; y: number } | null {
  const z = zoomOf(f);
  const off = rel ?? { x: 0, y: f.outerHeight - f.innerHeight * z };
  const x = (sx - f.screenX - off.x) / z;
  const y = (sy - f.screenY - off.y) / z;
  return x >= 0 && y >= 0 && x <= f.innerWidth && y <= f.innerHeight ? { x, y } : null;
}
export const onWindow = (f: PageFrame, sx: number, sy: number): boolean => sx >= f.screenX && sy >= f.screenY && sx < f.screenX + f.outerWidth && sy < f.screenY + f.outerHeight;

/** Liegen mehrere Desks unter der Maus, gilt der zuletzt benutzte (er liegt oben). */
export function topHit<H extends { win: string; focus: number }>(hits: Iterable<H>): H | null {
  let best: H | null = null;
  for (const h of hits) if (!best || h.focus > best.focus) best = h;
  return best;
}
export { STACK_MAX };
