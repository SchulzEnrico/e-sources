/**
 * A535 (F-290, Doc A531, P2): Den Plan eines Case im kleinen Bild bearbeiten – reine Rechnung, die Oberfläche steht in `PlanEdit.tsx`.
 *
 * Der Entwurf darf leere Slots haben, der gespeicherte Plan nicht (`parsePlan` nimmt sie heraus, der Nachbar bekommt den Platz). So bleibt
 * der Plan auch für Geräte mit A533 und A534 lesbar. Von selbst entsteht nie ein Stack: Auf einem belegten Slot wird getauscht.
 */
import { parsePlan } from './casePlan';
import { cover, homeOf, homeRect, treeWithHomes } from './homePlace';
import * as T from './tree';
import type { CasePad, CasePlan, PortalSet, SetHome } from './types';
import { PAD_SHEETS_MAX } from './noteObjects';
import { STACK_MAX } from './workspace';

/**
 * A536 (P11): In einem Platz liegen Collections (Slot) oder genau ein Pad. Im Entwurf steht das Pad als Schlüssel `@1`, `@2` … in `slots`,
 * so gelten Ziehen, Tauschen und Teilen für beide gleich. Ein Pad ohne Platz schwebt über den Slots.
 */
export interface Draft { tree: T.Node; slots: Record<string, string[]>; stage?: string; fixed?: true; pads?: Record<string, CasePad> }
export const isPad = (item: string | undefined): boolean => !!item?.startsWith('@');
/** So viele Pads nimmt ein Plan (`parsePlan`) */
export const PLAN_PADS = 12;
/** So viele Slots bietet der Editor an. Vom Desk übernommene Pläne dürfen mehr haben */
export const PLAN_SLOTS = 12;
export const PLAN_MIN: T.Min = { w: 0.1, h: 0.12 };
/** Breite : Höhe des kleinen Bilds */
export const PLAN_AR = 2;
export type PlanZone = 'center' | 'stack' | T.Side;

const even = (l: string[]): T.Node | null => T.standard(l, 2, Math.max(2, Math.ceil(l.length / 2)), 'landscape');
/** Case ohne Plan, wie beim Aufrufen: gleich große Slots, Collections mit Stammplatz liegen dort (A537, P5) */
export const evenTree = (sets: readonly Pick<PortalSet, 'id' | 'home'>[]): T.Node | null => { const l = sets.slice(0, 6); return treeWithHomes(l.map((s) => s.id), new Map(l.flatMap((s) => { const r = homeRect(s.home); return r ? [[s.id, r] as const] : []; })), even); };
const listOf = (d: Draft, slot: string): string[] => d.slots[slot] ?? [];
export const slotOf = (d: Draft, set: string): string | undefined => T.leaves(d.tree).find((id) => listOf(d, id).includes(set));
/** Slots in Lesereihenfolge, daraus auch ihre Nummern */
export const slotIds = (d: Draft): string[] => T.readingOrder(d.tree);
export const emptySlots = (d: Draft): string[] => slotIds(d).filter((id) => !listOf(d, id).length);
export const placed = (d: Draft): string[] => slotIds(d).flatMap((id) => listOf(d, id));
const fresh = (d: Draft): string => { const all = new Set(T.leaves(d.tree)); let n = 1; while (all.has(`s${n}`)) n++; return `s${n}`; };
const withSlots = (d: Draft, change: Record<string, string[]>): Draft => ({ ...d, slots: Object.fromEntries(Object.entries({ ...d.slots, ...change }).filter(([, l]) => l.length)) });

export function draftOf(plan: CasePlan | undefined, sets: readonly string[], all: readonly Pick<PortalSet, 'id' | 'home'>[] = []): Draft {
  const pads = Object.fromEntries((plan?.pads ?? []).map((p, i) => [`@${i + 1}`, p] as const)); const withPads = plan?.pads?.length ? { pads } : {};
  if (plan?.tree) {
    const slots = Object.fromEntries(Object.entries(plan.slots).map(([k, l]) => [k, l.filter((s) => sets.includes(s))] as const).filter(([, l]) => l.length));
    for (const [k, p] of Object.entries(pads)) if (p.slot) slots[p.slot] = [k];
    return { ...withPads, tree: plan.tree, slots, ...(plan.stage ? { stage: plan.stage } : {}), ...(plan.stage && plan.fixed ? { fixed: true as const } : {}) };
  }
  const ids = sets.slice(0, 6).map((_, i) => `s${i + 1}`); const homeOfSet = (id: string) => all.find((s) => s.id === id)?.home;
  return { ...withPads, tree: evenTree(ids.map((id, i) => ({ id, home: homeOfSet(sets[i]!) }))) ?? { id: 's1' }, slots: Object.fromEntries(ids.map((id, i) => [id, [sets[i]!]])) };
}
/** Was davon gespeichert wird */
export function planOf(d: Draft): CasePlan | undefined {
  const pads = Object.entries(d.pads ?? {}).map(([k, { slot: _s, ...p }]) => { const slot = slotOf(d, k); if (!slot) return p; const { docked: _d, ...open } = p; return { ...open, slot }; }); // eslint-disable-line @typescript-eslint/no-unused-vars
  return parsePlan({ tree: d.tree, slots: Object.fromEntries(Object.entries(d.slots).filter(([, l]) => !l.some(isPad))), ...(d.stage ? { stage: d.stage } : {}), ...(d.fixed ? { fixed: true } : {}), ...(pads.length ? { pads } : {}) });
}

const row = (...c: T.Node[]): T.Node => ({ dir: 'row', children: c, sizes: c.map(() => 1 / c.length) });
const col = (...c: T.Node[]): T.Node => ({ dir: 'col', children: c, sizes: c.map(() => 1 / c.length) });
const L = (n: number): T.Node => ({ id: `t${n}` });
export type TemplateId = 'one' | 'cols2' | 'rows2' | 'left1' | 'right1' | 'top1' | 'cols3' | 'grid4' | 'left1r3' | 'grid6';
export const TEMPLATES: { id: TemplateId; tree: T.Node }[] = [
  { id: 'one', tree: L(1) }, { id: 'cols2', tree: row(L(1), L(2)) }, { id: 'rows2', tree: col(L(1), L(2)) },
  { id: 'left1', tree: row(L(1), col(L(2), L(3))) }, { id: 'right1', tree: row(col(L(1), L(2)), L(3)) }, { id: 'top1', tree: col(L(1), row(L(2), L(3))) },
  { id: 'cols3', tree: row(L(1), L(2), L(3)) }, { id: 'grid4', tree: col(row(L(1), L(2)), row(L(3), L(4))) },
  { id: 'left1r3', tree: { dir: 'row', sizes: [0.6, 0.4], children: [L(1), col(L(2), L(3), L(4))] } }, { id: 'grid6', tree: col(row(L(1), L(2), L(3)), row(L(4), L(5), L(6))) },
];
const same = (a: T.Node, b: T.Node): boolean => (T.isLeaf(a) || T.isLeaf(b) ? T.isLeaf(a) && T.isLeaf(b) : a.dir === b.dir && a.children.length === b.children.length && a.sizes.every((s, i) => Math.abs(s - b.sizes[i]!) < 0.01) && a.children.every((c, i) => same(c, b.children[i]!)));
/** Welche Vorlage liegt gerade genau so da? */
export const templateOf = (d: Draft): TemplateId | undefined => TEMPLATES.find((t) => same(t.tree, d.tree))?.id;

/** Aufteilung wählen: Was schon liegt, bleibt in Lesereihenfolge, freie Slots nehmen die übrigen Collections des Case auf */
export function applyTemplate(d: Draft, id: TemplateId, sets: readonly string[]): Draft {
  const tpl = TEMPLATES.find((t) => t.id === id)!; const order = T.readingOrder(tpl.tree); const inPlan = placed(d);
  const lists = [...slotIds(d).map((s) => listOf(d, s)).filter((l) => l.length), ...sets.filter((s) => !inPlan.includes(s)).map((s) => [s])];
  let tree = tpl.tree; const slots: Record<string, string[]> = {};
  order.forEach((t, i) => { tree = T.replaceLeaf(tree, t, `s${i + 1}`); if (lists[i]) slots[`s${i + 1}`] = lists[i]!; });
  const front = d.stage && listOf(d, d.stage)[0]; const stage = front && Object.keys(slots).find((k) => slots[k]![0] === front);
  return { ...(d.pads ? { pads: d.pads } : {}), tree, slots, ...(stage ? { stage, ...(d.fixed ? { fixed: true as const } : {}) } : {}) };
}

export function removeSlot(d: Draft, slot: string): Draft {
  const tree = T.removeLeaf(d.tree, slot); if (!tree) return d;
  const { stage, fixed, ...rest } = withSlots(d, { [slot]: [] }); const keep = stage && stage !== slot;
  return { ...rest, tree, ...(keep ? { stage, ...(fixed ? { fixed } : {}) } : {}) };
}
const canSplit = (d: Draft, slot: string, dir: T.Dir): boolean => { const r = T.rects(d.tree).get(slot); return !!r && (dir === 'row' ? r.w >= 2 * PLAN_MIN.w : r.h >= 2 * PLAN_MIN.h) && T.leaves(d.tree).length < PLAN_SLOTS; };
export const splitable = canSplit;
/** Slot teilen: Der neue liegt rechts daneben bzw. darunter und ist leer */
export function split(d: Draft, slot: string, dir: T.Dir): { draft: Draft; slot: string } {
  if (!canSplit(d, slot, dir)) return { draft: d, slot };
  const id = fresh(d); return { draft: { ...d, tree: T.insertAt(d.tree, slot, id, dir === 'row' ? 'right' : 'bottom') }, slot: id };
}

/** Darf die Collection hierhin? Sonst zeigt das Bild kein Ziel */
export function canPlace(d: Draft, set: string, slot: string, zone: PlanZone): boolean {
  const from = slotOf(d, set); const list = listOf(d, slot); const mixed = isPad(set) || list.some(isPad);
  // A536: Ein Pad teilt sich seinen Platz mit nichts, getauscht wird nur Platz gegen Platz
  if (zone === 'center') return list[0] !== set && (!mixed || (list.length < 2 && (!from || listOf(d, from).length < 2)));
  if (zone === 'stack') return !mixed && from !== slot && list.length < STACK_MAX;
  if (from === slot && list.length === 1) return false;
  // Ein Slot, der dadurch leer wird, fällt weg: Die Zahl der Slots bleibt gleich
  const r = T.rects(d.tree).get(slot); const wide = zone === 'left' || zone === 'right'; const moves = !!from && listOf(d, from).length === 1;
  return !!r && (wide ? r.w >= 2 * PLAN_MIN.w : r.h >= 2 * PLAN_MIN.h) && (moves || T.leaves(d.tree).length < PLAN_SLOTS);
}
/** Ablegen: Mitte = hinein bzw. tauschen, Rand = neuer Slot an dieser Seite, 'stack' = hinter die vordere */
export function place(d: Draft, set: string, slot: string, zone: PlanZone): Draft {
  if (!canPlace(d, set, slot, zone)) return d;
  const from = slotOf(d, set); const list = listOf(d, slot); const without = (l: string[]) => l.filter((s) => s !== set);
  if (zone === 'center') {
    if (from && (isPad(set) || list.some(isPad))) return swapSlots(d, from, slot);
    if (from === slot) return withSlots(d, { [slot]: [set, ...without(list)] });
    const old = list[0]; const next = [set, ...list.slice(1)];
    return withSlots(d, { [slot]: next, ...(from ? { [from]: listOf(d, from).flatMap((s) => (s === set ? (old ? [old] : []) : [s])) } : {}) });
  }
  if (zone === 'stack') return withSlots(d, { ...(from ? { [from]: without(listOf(d, from)) } : {}), [slot]: [...list, set] });
  const id = fresh(d); const next = withSlots({ ...d, tree: T.insertAt(d.tree, slot, id, zone) }, { ...(from ? { [from]: without(listOf(d, from)) } : {}), [id]: [set] });
  if (!from || listOf(next, from).length) return next;
  const stage = d.stage === from; const cut = removeSlot(next, from); return stage ? { ...cut, stage: id, ...(d.fixed ? { fixed: true as const } : {}) } : cut;
}
/** Aus der Liste gewählt, ohne Ziel: gewählter Slot, wenn er frei ist, sonst der erste freie, sonst ein neuer neben dem größten */
export function addTo(d: Draft, set: string, slot?: string): { draft: Draft; slot: string } | null {
  const free = emptySlots(d); const to = slot && free.includes(slot) ? slot : free[0]; if (to) return { draft: place(d, set, to, 'center'), slot: to };
  const big = T.largestLeaf(d.tree, PLAN_AR); const r = T.rects(d.tree).get(big)!; const zone: T.Side = r.w * PLAN_AR >= r.h ? 'right' : 'bottom';
  if (!canPlace(d, set, big, zone)) return null;
  const draft = place(d, set, big, zone); return { draft, slot: slotOf(draft, set)! };
}
/** Aus dem Plan nehmen, der Slot bleibt leer stehen */
export const takeOut = (d: Draft, set: string): Draft => { const from = slotOf(d, set); return from ? withSlots(d, { [from]: listOf(d, from).filter((s) => s !== set) }) : d; };
/** Zwei Slots tauschen Platz und Größe */
export const swapSlots = (d: Draft, a: string, b: string): Draft => ({ ...d, tree: T.swapLeaves(d.tree, a, b) });
export function setStage(d: Draft, slot: string): Draft { if (listOf(d, slot).some(isPad)) return d; const { stage, fixed: _f, ...rest } = d; return stage === slot ? rest : { ...rest, stage: slot }; } // eslint-disable-line @typescript-eslint/no-unused-vars

// ---- A536 (P11): Pads
export const padsIn = (d: Draft): [string, CasePad][] => Object.entries(d.pads ?? {});
/** Neues Pad mit diesem Sheet auf einen Platz legen: gewählter freier Platz, sonst der erste freie, sonst daneben */
export function addPad(d: Draft, sheet: string, slot?: string): { draft: Draft; slot: string } | null {
  if (padsIn(d).length >= PLAN_PADS || padsIn(d).some(([, p]) => p.sheets.includes(sheet))) return null;
  let n = 1; while (d.pads?.[`@${n}`]) n++;
  return addTo({ ...d, pads: { ...d.pads, [`@${n}`]: { sheets: [sheet], active: sheet } } }, `@${n}`, slot);
}
const setPad = (d: Draft, k: string, p: CasePad): Draft => ({ ...d, pads: { ...d.pads, [k]: p } });
/** Weiteres Sheet als Reiter; dasselbe Sheet liegt je Case nur in einem Pad */
export function addPadSheet(d: Draft, k: string, sheet: string): Draft {
  const p = d.pads?.[k]; if (!p || p.sheets.length >= PAD_SHEETS_MAX || padsIn(d).some(([, x]) => x.sheets.includes(sheet))) return d;
  return setPad(d, k, { ...p, sheets: [...p.sheets, sheet] });
}
/** Dieses Sheet ist beim Aufrufen zu sehen */
export const frontSheet = (d: Draft, k: string, sheet: string): Draft => { const p = d.pads?.[k]; return p?.sheets.includes(sheet) ? setPad(d, k, { ...p, active: sheet }) : d; };
/** Sheet aus dem Pad nehmen; das letzte nimmt das Pad mit, der Platz bleibt frei stehen */
export function dropPadSheet(d: Draft, k: string, sheet: string): Draft {
  const p = d.pads?.[k]; if (!p?.sheets.includes(sheet)) return d; const sheets = p.sheets.filter((s) => s !== sheet);
  return sheets.length ? setPad(d, k, { ...p, sheets, active: p.active && p.active !== sheet ? p.active : sheets[0]! }) : dropPad(d, k);
}
export function dropPad(d: Draft, k: string): Draft { const { pads, ...rest } = takeOut(d, k); const { [k]: _g, ...left } = pads ?? {}; return { ...rest, ...(Object.keys(left).length ? { pads: left } : {}) }; } // eslint-disable-line @typescript-eslint/no-unused-vars
/** Pad vom Platz nehmen: Es schwebt an derselben Stelle weiter */
export function floatOut(d: Draft, k: string): Draft { const at = slotOf(d, k); const p = d.pads?.[k]; const r = at && T.rects(d.tree).get(at); return p && r ? takeOut(setPad(d, k, { ...p, place: { ...r } }), k) : d; }

/** Trennlinie: Sie gehört zu dem Blatt links bzw. oben davon */
export interface Line { leaf: string; edge: 'right' | 'bottom'; /** Lage und Länge als Anteil der Fläche */ x: number; y: number; len: number }
export function lines(tree: T.Node): Line[] {
  const out: Line[] = [];
  const walk = (n: T.Node, b: T.FRect) => {
    if (T.isLeaf(n)) return; let off = 0;
    n.children.forEach((c, i) => {
      const s = n.sizes[i]!; const box = n.dir === 'row' ? { x: b.x + off * b.w, y: b.y, w: s * b.w, h: b.h } : { x: b.x, y: b.y + off * b.h, w: b.w, h: s * b.h }; off += s; walk(c, box);
      if (i === n.children.length - 1) return;
      // Ein Blatt, dessen rechte bzw. untere Kante genau hier liegt
      let l = c; while (!T.isLeaf(l)) l = l.children[l.dir === n.dir ? l.children.length - 1 : 0]!;
      out.push(n.dir === 'row' ? { leaf: l.id, edge: 'right', x: box.x + box.w, y: b.y, len: b.h } : { leaf: l.id, edge: 'bottom', x: b.x, y: box.y + box.h, len: b.w });
    });
  };
  walk(tree, T.FULL); return out;
}
export const moveEdge = (tree: T.Node, l: Pick<Line, 'leaf' | 'edge'>, delta: number): T.Node => T.resizeEdge(tree, l.leaf, l.edge, delta, PLAN_MIN);
export const moveLine = (d: Draft, l: Pick<Line, 'leaf' | 'edge'>, delta: number): Draft => { const tree = moveEdge(d.tree, l, delta); return tree === d.tree ? d : { ...d, tree }; };

/** A537: Andere Aufteilung für den Stammplatz: Er wandert auf den Platz, der den bisherigen am besten trifft */
export function nearestHome(tree: T.Node, was: T.FRect): SetHome | undefined { const all = [...T.rects(tree)].map(([id, r]) => ({ id, hit: cover(r, was) })).sort((a, b) => b.hit - a.hit); return homeOf(tree, all[0]!.id); }

/** Zeiger über einem Slot: am Rand die Seite, sonst die Mitte */
export function zoneAt(fx: number, fy: number, rim = 0.24): PlanZone {
  const d = { left: fx, right: 1 - fx, top: fy, bottom: 1 - fy }; const [side, v] = (Object.entries(d) as [T.Side, number][]).sort((a, b) => a[1] - b[1])[0]!;
  return v < rim ? side : 'center';
}
/** Rahmen des Ziels innerhalb des Slots */
export const zoneRect = (r: T.FRect, z: PlanZone): T.FRect => (z === 'left' ? { ...r, w: r.w / 2 } : z === 'right' ? { ...r, x: r.x + r.w / 2, w: r.w / 2 } : z === 'top' ? { ...r, h: r.h / 2 } : z === 'bottom' ? { ...r, y: r.y + r.h / 2, h: r.h / 2 } : r);
