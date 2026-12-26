/**
 * A533 (F-290, Doc A531, Weg B, P2, P7, P11): Der Plan eines Case – Slots mit Collections und Pads mit ihren Sheets, dazu Größen und Main Stage.
 * Er hält nur Verweise (Collections aus `portalSets`, Sheets aus `noteViews`), keine Portale und keine Tabs. So gilt er auf jedem Gerät.
 */
import { padsOn, placeOf } from './pads';
import { SLOTS_MAX, type ScreenSetup } from './screen';
import * as T from './tree';
import type { CasePad, CasePlan, Workspace } from './types';
import { STACK_MAX, viewOf } from './workspace';

const PADS_MAX = 12;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const texts = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && !!x))] : []);
const share = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;

/** Baum ohne diese Plätze; null = nichts übrig */
export const dropLeaves = (tree: T.Node | null, gone: readonly string[]): T.Node | null => gone.reduce<T.Node | null>((t, id) => t && T.removeLeaf(t, id), tree);

export function parsePlan(v: unknown): CasePlan | undefined {
  if (!isObj(v)) return undefined;
  const out: CasePlan = { slots: {} };
  // A536 (P11): Ein Platz im Baum gehört einer Collection oder einem Pad, das Pad nennt ihn in `slot`
  const raw = (Array.isArray(v.pads) ? v.pads : []).slice(0, PADS_MAX).filter((p): p is Record<string, unknown> => isObj(p) && texts(p.sheets).length > 0);
  const padAt = new Map<string, Record<string, unknown>>();
  if (T.isNode(v.tree) && isObj(v.slots)) {
    const all = T.leaves(v.tree); const used = new Set<string>();
    if (all.length <= SLOTS_MAX && new Set(all).size === all.length) {
      for (const id of all) { const sets = texts(v.slots[id]).filter((s) => !used.has(s)).slice(0, STACK_MAX); sets.forEach((s) => used.add(s)); if (sets.length) { out.slots[id] = sets; continue; } const p = raw.find((x) => x.slot === id && x.docked !== true); if (p) padAt.set(id, p); }
      const tree = dropLeaves(v.tree, all.filter((id) => !out.slots[id] && !padAt.has(id))); if (tree) out.tree = tree;
      if (tree && typeof v.stage === 'string' && out.slots[v.stage]) { out.stage = v.stage; if (v.fixed === true) out.fixed = true; }
    }
  }
  const rects = out.tree ? T.rects(out.tree) : undefined;
  const pads = raw.map((p): CasePad => {
    const sheets = texts(p.sheets); const slot = [...padAt].find(([, x]) => x === p)?.[0];
    // `place` steht auch bei festen Pads da: Geräte bis A535 kennen `slot` nicht und zeigen das Pad dort schwebend
    const at = slot ? rects?.get(slot) : p.place; const place = isObj(at) && share(at.x) && share(at.y) && share(at.w) && share(at.h) ? { x: at.x, y: at.y, w: at.w, h: at.h } : undefined;
    return { sheets, ...(typeof p.active === 'string' && sheets.includes(p.active) ? { active: p.active } : {}), ...(place ? { place } : {}), ...(p.docked === true ? { docked: true as const } : {}), ...(slot ? { slot } : {}) };
  });
  if (pads.length) out.pads = pads;
  return out.tree || out.pads ? out : undefined;
}

/** Wie viele Slots und Pads der Plan vorsieht */
export const planSize = (p: CasePlan | undefined): { slots: number; pads: number } => ({ slots: p?.tree ? T.leaves(p.tree).filter((id) => p.slots[id]).length : 0, pads: p?.pads?.length ?? 0 });
/** Collections im Plan, in Lesereihenfolge der Slots, je Slot die vordere zuerst */
export const planSets = (p: CasePlan | undefined): string[] => (p?.tree ? T.readingOrder(p.tree).flatMap((id) => p.slots[id] ?? []) : []);

export interface Taken { plan: CasePlan | undefined; /** Collections im Dock dieses Desks */ dock: string[]; /** Portale ohne eigenen Namen, sie fehlen im Plan */ unnamed: number }
/** „Vom Desk übernehmen“ (P7): die Aufteilung, wie sie gerade zu sehen ist */
export function planFromDesk(ws: Workspace, setup: ScreenSetup): Taken {
  const win = setup.win ?? ''; const v = viewOf(ws, setup); const known = new Set((ws.portalSets ?? []).map((s) => s.id)); const used = new Set<string>();
  let tree = v.tree; const slots: Record<string, string[]> = {}; const name = new Map<string, string>(); let unnamed = 0;
  const setOf = (p: { set?: string }) => (p.set && known.has(p.set) ? p.set : '');
  for (const id of v.tree ? T.readingOrder(v.tree) : []) {
    if (v.pads.some((p) => p.id === id)) { const to = `s${name.size + 1}`; name.set(id, to); continue; } // A536: fester Platz eines Pads
    const slot = v.slots.find((s) => s.id === id); const list = slot ? [slot.front, ...slot.panels.filter((p) => p !== slot.front)] : [];
    unnamed += list.filter((p) => !setOf(p) && p.tabs.some((t) => t.url)).length;
    const sets = [...new Set(list.map(setOf))].filter((s) => s && !used.has(s)); sets.forEach((s) => used.add(s));
    if (!sets.length) { tree = dropLeaves(tree, [id]); continue; }
    const to = `s${name.size + 1}`; name.set(id, to); slots[to] = sets;
  }
  for (const [from, to] of name) if (tree) tree = T.replaceLeaf(tree, from, to);
  const st = ws.deskNotes?.[win]?.stage; const stage = st && name.get(st.area);
  const pads = padsOn(ws, win).filter((p) => !p.notes && !p.tasks && !p.filler && p.sheets.length).slice(0, PADS_MAX).map((p): CasePad => {
    const place = placeOf(ws, win, p.id); const slot = name.get(v.pads.find((x) => x.pad === p.id)?.id ?? ''); return { sheets: p.sheets, active: p.active, ...(p.docked ? { docked: true as const } : place ? { place } : {}), ...(slot ? { slot } : {}) };
  });
  const dock = [...new Set(v.dock.map(setOf))].filter((s) => s && !used.has(s)); unnamed += v.dock.filter((p) => !setOf(p) && p.tabs.some((t) => t.url)).length;
  const plan = parsePlan({ ...(tree ? { tree } : {}), slots, ...(tree && stage ? { stage, ...(st!.fixed ? { fixed: true as const } : {}) } : {}), ...(pads.length ? { pads } : {}) });
  return { plan, dock, unnamed };
}

/** Verweise auf Collections umschreiben (gleiche Namen von zwei Geräten werden eine, `setNames.ts`) */
export function relinkPlan(p: CasePlan, to: ReadonlyMap<string, string>): CasePlan {
  if (!planSets(p).some((s) => to.has(s))) return p;
  return parsePlan({ ...p, slots: Object.fromEntries(Object.entries(p.slots).map(([k, l]) => [k, l.map((s) => to.get(s) ?? s)])) }) ?? p;
}
