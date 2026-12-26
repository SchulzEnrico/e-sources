/**
 * A537 (F-290, Doc A531, P4 und P5): Stammplatz einer Collection. Gespeichert ist das kleine Bild, in dem er gewählt wurde: die Aufteilung und
 * der Platz darin. Auf dem Desk zählt nur, wo dieser Platz liegt und wie groß er ist, die Slots dort dürfen anders geschnitten sein.
 *
 * Reihenfolge beim Aufrufen: ein Slot, der dort schon liegt, sonst ein neuer an dieser Stelle, sonst der Slot, der ihm am nächsten kommt.
 * Verschoben oder geschlossen wird dafür nichts.
 */
import { caseIdOf } from './caseDeskId';
import { type ScreenSetup, SLOTS_MAX } from './screen';
import * as T from './tree';
import type { SetHome, Workspace } from './types';
import { STACK_MAX, areaIn, canAddArea, addArea, addPanel, setArrangement, viewOf } from './workspace';

/** Ab dieser Deckung gilt ein Slot als derselbe Platz bzw. als nächster */
const SAME = 0.75, NEAR = 0.5;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Plätze heißen im gespeicherten Bild immer s1, s2 … in Lesereihenfolge */
export function homeOf(tree: T.Node, slot: string): SetHome | undefined {
  const order = T.readingOrder(tree); if (order.length < 2 || !order.includes(slot)) return undefined;
  let out = tree; order.forEach((id, i) => { out = T.replaceLeaf(out, id, `~${i + 1}`); }); order.forEach((_, i) => { out = T.replaceLeaf(out, `~${i + 1}`, `s${i + 1}`); });
  return { tree: out, slot: `s${order.indexOf(slot) + 1}` };
}
export function parseHome(v: unknown): SetHome | undefined {
  if (!isObj(v) || !T.isNode(v.tree) || typeof v.slot !== 'string') return undefined;
  const all = T.leaves(v.tree); return all.length <= SLOTS_MAX && new Set(all).size === all.length ? homeOf(v.tree, v.slot) : undefined;
}
export const homeRect = (h: SetHome | undefined): T.FRect | undefined => (h ? T.rects(h.tree).get(h.slot) : undefined);

export type Across = 'left' | 'center' | 'right' | ''; export type Down = 'top' | 'middle' | 'bottom' | '';
/** Lage in Worten; '' = geht über die ganze Breite bzw. Höhe */
export function whereOf(r: T.FRect): { x: Across; y: Down } {
  const at = (a: number, len: number) => (len > 0.97 ? 0 : a < 0.02 ? 1 : a + len > 0.98 ? 3 : 2);
  return { x: (['', 'left', 'center', 'right'] as const)[at(r.x, r.w)]!, y: (['', 'top', 'middle', 'bottom'] as const)[at(r.y, r.h)]! };
}

/** Deckung zweier Flächen, 0 bis 1 */
export function cover(a: T.FRect, b: T.FRect): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); if (w <= 0 || h <= 0) return 0;
  return (w * h) / (a.w * a.h + b.w * b.h - w * h);
}

/** Blatt auf diesen Anteil der ganzen Fläche bringen, seine Nachbarn in derselben Reihe teilen sich den Rest wie bisher */
function sized(n: T.Node, id: string, want: number, dir: T.Dir, extent = 1): T.Node {
  if (T.isLeaf(n)) return n;
  const i = n.children.findIndex((c) => T.isLeaf(c) && c.id === id);
  if (i >= 0 && n.dir === dir) {
    const rest = 1 - n.sizes[i]!; const f = Math.min(Math.max(want / extent, 0.15), 1 - 0.12 * (n.children.length - 1)); if (rest <= 0) return n;
    return { ...n, sizes: n.sizes.map((s, k) => (k === i ? f : (s / rest) * (1 - f))) };
  }
  return { ...n, children: n.children.map((c, k) => sized(c, id, want, dir, n.dir === dir ? extent * n.sizes[k]! : extent)) };
}
const SIDES: readonly T.Side[] = ['right', 'left', 'bottom', 'top'];
/** Neues Blatt dort einfügen, wo es den Stammplatz am besten trifft */
export function insertHome(tree: T.Node | null, id: string, want: T.FRect): { tree: T.Node; hit: number } {
  if (!tree) return { tree: { id }, hit: 1 };
  // Zuerst ganz schmal hinein, damit die Nachbarn ihr Verhältnis behalten; die Größe setzt danach `sized`
  let best: { tree: T.Node; hit: number } | null = null;
  const tries = SIDES.flatMap((side) => [T.addAtSide(tree, id, side), ...T.leaves(tree).map((leaf) => T.insertAt(tree, leaf, id, side, 1e-3))].map((t) => ({ t, side })));
  for (const { t, side } of tries) {
    const wide = side === 'left' || side === 'right'; const made = sized(t, id, wide ? want.w : want.h, wide ? 'row' : 'col');
    const hit = cover(T.rects(made).get(id)!, want); if (!best || hit > best.hit + 1e-6) best = { tree: made, hit };
  }
  return best!;
}
/** Mehrere nacheinander: zuerst die ohne Stammplatz gleich groß, dann jede an ihren Platz */
export function treeWithHomes(ids: readonly string[], homes: ReadonlyMap<string, T.FRect>, even: (ids: string[]) => T.Node | null): T.Node | null {
  if (!ids.some((id) => homes.has(id))) return even([...ids]);
  let tree = even(ids.filter((id) => !homes.has(id)));
  for (const id of ids) { const h = homes.get(id); if (h) tree = insertHome(tree, id, h).tree; }
  return tree;
}

/** Gilt der Stammplatz auf diesem Desk? Am Desk eines Case geht dessen Plan vor (P5) */
export function homeHere(ws: Workspace, win: string | undefined, setId: string): T.FRect | undefined {
  const c = ws.scenarios.find((x) => x.id === caseIdOf(win));
  if (c?.plan?.tree && Object.values(c.plan.slots).some((l) => l.includes(setId))) return undefined;
  return homeRect(ws.portalSets?.find((s) => s.id === setId)?.home);
}
/**
 * Neues, noch leeres Portal am Stammplatz. null = kein Stammplatz oder hier kein Platz, dann gilt alles wie ohne.
 * `max` = empfohlene Zahl Slots.
 */
export function addAtHome(ws: Workspace, setup: ScreenSetup, setId: string, max: number): Workspace | null {
  const want = homeHere(ws, setup.win, setId); const v = viewOf(ws, setup); if (!want || !v.arrangement || !v.slots.length) return null;
  const rects = T.rects(v.arrangement.tree); let near = { id: '', hit: 0 };
  for (const s of v.slots) { const r = rects.get(s.id); const hit = r ? cover(r, want) : 0; if (hit > near.hit && s.panels.length < STACK_MAX) near = { id: s.id, hit }; }
  if (near.hit >= SAME) return addPanel(ws, setup, near.id);
  if (canAddArea(ws, setup) && v.slots.length < max && insertHome(v.arrangement.tree, '?', want).hit > near.hit) {
    const had = new Set(ws.panels.map((p) => p.id)); const made = addArea(ws, setup, 'right'); const p = made.panels.find((x) => !had.has(x.id)); const arr = viewOf(made, setup).arrangement; const id = p && areaIn(arr, p.id);
    if (!arr || !id) return null;
    return setArrangement(made, setup, { ...arr, tree: insertHome(v.arrangement.tree, id, want).tree });
  }
  return near.hit >= NEAR ? addPanel(ws, setup, near.id) : null;
}
/** „Jetzigen Platz nehmen“: der Slot, in dem die Collection auf diesem Desk gerade liegt */
export function homeFromDesk(ws: Workspace, setup: ScreenSetup, setId: string): SetHome | undefined {
  const v = viewOf(ws, setup); const slot = v.slots.find((s) => s.panels.some((p) => p.set === setId)); return v.arrangement && slot ? homeOf(v.arrangement.tree, slot.id) : undefined;
}
