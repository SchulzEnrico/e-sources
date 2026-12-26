/**
 * A533 (F-290, Doc A531, P5–P8): Einen Case als eigenen Desk aufrufen und schließen, seinen Plan vom Desk übernehmen.
 *
 * Der freie Desk bleibt unverändert, auch was dort schon offen ist: Der Case bekommt eigene Portale und eigene Pads. Ist der Desk des Case
 * schon da, wird er nur gezeigt, so wie er verlassen wurde. Was nicht passt, liegt im Dock, der gespeicherte Plan ändert sich dadurch nie.
 */
import { setDeskSpace } from './afterWork';
import { caseDesk, caseIdOf, isCaseDesk } from './caseDeskId';
import { planFromDesk, planSets } from './casePlan';
import { type Called, setsOfCase } from './caseSets';
import { restSpace } from './caseSpaces';
import { casesOf, pickCase } from './cases';
import { homeRect, treeWithHomes } from './homePlace';
import { fill, pagesOf } from './portalSets';
import { type ScreenSetup, layoutKey, specOf } from './screen';
import { opensOutside } from './sourceOpen';
import * as T from './tree';
import { padsOf, padsOn, setPlace, tabAlive } from './pads';
import type { Arrangement, Case, CasePlan, Pad, PanelMeta, PortalSet, Workspace } from './types';
import { STACK_MAX, ensureAreaNames, newId, newPanel, panelsIn } from './workspace';

export const caseOfDesk = (ws: Workspace, win: string | undefined): Case | undefined => { const id = caseIdOf(win); return id ? casesOf(ws).find((c) => c.id === id) : undefined; };
export const caseIsOpen = (ws: Workspace, caseId: string): boolean => ws.windows.some((w) => w.id === caseDesk(caseId));
/** Gibt es beim Aufrufen etwas zu zeigen? */
export const caseHasContent = (ws: Workspace, c: Case): boolean => setsOfCase(ws, c).length > 0 || !!c.plan?.pads?.some((p) => p.sheets.some((s) => tabAlive(ws, s)));

/** Reihenfolge beim Aufrufen: zuerst, was der Plan nennt, dann die übrigen Collections des Case */
function ordered(ws: Workspace, c: Case): PortalSet[] {
  const all = setsOfCase(ws, c); const first = planSets(c.plan).flatMap((id) => all.find((s) => s.id === id) ?? []);
  return [...first, ...all.filter((s) => !first.includes(s))];
}

/** Anordnung für diesen Bildschirm. `max` = empfohlene Zahl Slots, gilt nur ohne Plan */
function arrange(ws: Workspace, setup: ScreenSetup, c: Case, max?: number): { arr: Arrangement; stage?: string; /** Pads, für die hier kein Platz ist */ out: string[] } | null {
  const mine = panelsIn(ws.panels, setup.win ?? ''); if (!mine.length) return null;
  const spec = specOf(setup); const cap = Math.max(spec.capacity, spec.max ?? 0); const of = (set: string) => mine.filter((p) => p.set === set).map((p) => p.id);
  const areas: Arrangement['areas'] = {}; const seen = new Set<string>();
  const put = (ids: string[]): string => { const id = `area-${ids[0]}`; areas[id] = { id, panels: ids, front: ids[0]! }; ids.forEach((x) => seen.add(x)); return id; };
  let tree: T.Node | null = null; let stage: string | undefined; const plan = c.plan; const pads: Record<string, string> = {}; const out: string[] = [];
  // A536 (P11): Das Pad zum Platz ist das mit denselben Sheets, je Case liegt ein Sheet nur in einem Pad
  const padAt = (leaf: string) => { const x = plan?.pads?.find((q) => q.slot === leaf); return x && padsOn(ws, setup.win ?? '').find((q) => !q.docked && q.sheets.some((s) => x.sheets.includes(s))); }; const allowed = new Set(ordered(ws, c).map((s) => s.id));
  if (plan?.tree) {
    tree = plan.tree; const order = T.readingOrder(plan.tree); let n = 0;
    // Zuerst die Main Stage, dann in Lesereihenfolge – so fehlt am kleineren Bildschirm nie das Wichtigste
    for (const leaf of plan.stage ? [plan.stage, ...order.filter((x) => x !== plan.stage)] : order) {
      const pad = padAt(leaf);
      if (pad && n < cap) { const id = `pad-${pad.id}`; pads[id] = pad.id; n++; if (tree) tree = T.replaceLeaf(tree, leaf, id); continue; }
      if (pad) out.push(pad.id);
      const ids = (plan.slots[leaf] ?? []).filter((s) => allowed.has(s)).flatMap(of).slice(0, STACK_MAX);
      if (!ids.length || n >= cap) { tree = tree && T.removeLeaf(tree, leaf); continue; }
      const id = put(ids); n++; if (tree) tree = T.replaceLeaf(tree, leaf, id); if (leaf === plan.stage) stage = id;
    }
  }
  // Nur Pads haben hier Platz oder stehen im Plan: Daneben bleibt immer ein Slot
  if (tree && !Object.keys(areas).length) tree = T.addToLargest(tree, put([mine[0]!.id]), spec.aspect);
  if (!tree) {
    const groups = ordered(ws, c).map((s) => ({ ids: of(s.id).slice(0, STACK_MAX), home: homeRect(s.home) })).filter((g) => g.ids.length); const list = groups.length ? groups : [{ ids: [mine[0]!.id], home: undefined }];
    // A537 (P5): Ohne Plan gilt der Stammplatz, die übrigen Collections teilen sich den Rest
    const homes = new Map<string, T.FRect>(); const slots = list.slice(0, Math.max(1, Math.min(cap, max ?? cap))).map((g) => { const id = put(g.ids); if (g.home) homes.set(id, g.home); return id; });
    tree = treeWithHomes(slots, homes, (l) => T.standard(l, spec.lines, spec.perLine, spec.orientation));
  }
  if (!tree) return null;
  const dock = mine.filter((p) => !seen.has(p.id)).map((p) => p.id);
  return { arr: { tree, areas, ...(Object.keys(pads).length ? { pads } : {}), ...(dock.length ? { dock } : {}) }, ...(stage ? { stage } : {}), out };
}

function arranged(ws: Workspace, setup: ScreenSetup, c: Case, max?: number): Workspace {
  const a = arrange(ws, setup, c, max); if (!a) return ws; const win = setup.win ?? '';
  const next = { ...ws, layouts: { ...ws.layouts, [layoutKey(setup)]: a.arr } };
  return ensureAreaNames(a.stage ? { ...next, deskNotes: { ...next.deskNotes, [win]: { ...next.deskNotes?.[win], stage: { area: a.stage, ...(c.plan?.fixed ? { fixed: true } : {}) } } } } : next, setup);
}

/** Anderer Bildschirm als beim Aufrufen: Auch dort beginnt der Desk mit dem Plan statt mit gleich großen Slots */
export function planHere(ws: Workspace, setup: ScreenSetup): Workspace {
  const c = caseOfDesk(ws, setup.win); if (!c?.plan?.tree || ws.layouts[layoutKey(setup)]) return ws;
  const a = arrange(ws, setup, c); return a ? ensureAreaNames({ ...ws, layouts: { ...ws.layouts, [layoutKey(setup)]: a.arr } }, setup) : ws;
}

/** Eigene Portale dieses Desks für eine Collection, mehr als sieben Seiten verteilen sich auf weitere */
function addSet(ws: Workspace, win: string, s: PortalSet): { ws: Workspace; pages: number; out: number } {
  const all = pagesOf(ws, s).map((p) => p.url); const want = all.filter((u) => !opensOutside(ws, u)); let next = ws; let rest = want;
  for (let n = 1; n === 1 || (rest.length && n <= STACK_MAX); n++) {
    const p: PanelMeta = { ...newPanel(n > 1 ? `${s.name} ${n}` : s.name), win, set: s.id, ...(s.tint ? { tint: s.tint } : {}), ...(s.linkTo ? { linkTo: s.linkTo } : {}) };
    const r = fill({ ...next, panels: [...next.panels, p] }, p.id, rest); next = r.ws; rest = r.rest;
  }
  return { ws: next, pages: want.length - rest.length, out: all.length - want.length };
}

export interface Opened extends Called { /** Desk des Case */ win: string; /** war schon offen, nichts wurde neu angelegt */ already: boolean }
/** null = nichts zu zeigen (weder Collection noch Pad) */
export function openCase(ws: Workspace, caseId: string, here: ScreenSetup, max: number): Opened | null {
  const c = casesOf(ws).find((x) => x.id === caseId); if (!c) return null;
  const win = caseDesk(caseId); const sets = ordered(ws, c); const ids = sets.map((s) => s.id);
  if (caseIsOpen(ws, caseId)) return { ws: pickCase(ws, win, caseId), win, already: true, sets: ids, pages: 0, out: 0, away: 0 };
  if (!caseHasContent(ws, c)) return null;
  const setup: ScreenSetup = { ...here, win }; let pages = 0, out = 0;
  let next: Workspace = { ...ws, windows: [...ws.windows, { id: win, name: c.name }], winSetup: { ...ws.winSetup, [win]: layoutKey(setup) } };
  for (const s of sets) { const r = addSet(next, win, s); next = r.ws; pages += r.pages; out += r.out; }
  // Nur Pads im Plan: Ein leeres Portal hält den Desk offen
  if (!sets.length) next = { ...next, panels: [...next.panels, { ...newPanel(`Portal ${next.nextNumber}`), win }], nextNumber: next.nextNumber + 1 };
  for (const p of c.plan?.pads ?? []) {
    const sheets = p.sheets.filter((s) => tabAlive(next, s)); if (!sheets.length) continue;
    const pad: Pad = { id: newId(), desk: win, sheets, active: p.active && sheets.includes(p.active) ? p.active : sheets[0]!, ...(p.docked ? { docked: true } : {}) };
    next = { ...next, pads: [...padsOf(next), pad] }; if (p.place) next = setPlace(next, win, pad.id, p.place);
  }
  next = arranged(next, setup, c, max);
  // Was am kleineren Bildschirm keinen Platz hat, liegt im Dock (P8), Pads wie Portale
  const late = new Set(arrange(next, setup, c, max)?.out); if (late.size) next = { ...next, pads: padsOf(next).map((p) => (late.has(p.id) ? { ...p, docked: true } : p)) };
  return { ws: pickCase(setDeskSpace(next, win, restSpace(ws, c)), win, caseId), win, already: false, sets: ids, pages, out, away: 0 };
}

/** P16: Case einzeln schließen. Seine Portale und Pads gehen mit, nichts wandert auf den freien Desk */
export function closeCase(ws: Workspace, win: string): Workspace {
  if (!isCaseDesk(win)) return ws;
  const without = <V,>(r: Record<string, V> | undefined): Record<string, V> | undefined => { if (!r || !(win in r)) return r; const { [win]: _g, ...rest } = r; return Object.keys(rest).length ? rest : undefined; }; // eslint-disable-line @typescript-eslint/no-unused-vars
  const keys = (r: Workspace['layouts']) => Object.fromEntries(Object.entries(r).filter(([k]) => !k.startsWith(`${win}/`)));
  const out: Workspace = { ...ws, panels: ws.panels.filter((p) => p.win !== win), windows: ws.windows.filter((w) => w.id !== win), layouts: keys(ws.layouts), preferred: keys(ws.preferred), winSetup: without(ws.winSetup) ?? {} };
  const gone = new Set(ws.panels.filter((p) => p.win === win).map((p) => p.id));
  if (ws.bookmarks.some((b) => b.panels.some((x) => gone.has(x)))) out.bookmarks = ws.bookmarks.map((b) => (b.panels.some((x) => gone.has(x)) ? { ...b, panels: b.panels.filter((x) => !gone.has(x)) } : b));
  const pads = padsOf(ws).filter((p) => p.desk !== win); if (pads.length) out.pads = pads; else delete out.pads;
  for (const k of ['padDesks', 'deskNotes', 'deskLayouts', 'deskGroups', 'groupOn', 'deskProjects', 'deskLooks', 'deskSpaces', 'activeCase', 'setSlots'] as const) {
    const v = without(ws[k] as Record<string, unknown> | undefined); if (v) (out as unknown as Record<string, unknown>)[k] = v; else delete out[k];
  }
  return out;
}

export interface TookPlan { ws: Workspace; slots: number; pads: number; dock: number; unnamed: number }
/** „Vom Desk übernehmen“ (P7): Plan und zugehörige Collections. null = auf dem Desk liegt nichts, was ein Plan halten kann */
export function takePlan(ws: Workspace, caseId: string, setup: ScreenSetup): TookPlan | null {
  const c = casesOf(ws).find((x) => x.id === caseId); if (!c) return null;
  const { plan, dock, unnamed } = planFromDesk(ws, setup); if (!plan) return null;
  const sets = [...new Set([...planSets(plan), ...dock, ...(c.sets ?? [])])];
  return { ws: { ...ws, scenarios: casesOf(ws).map((x) => (x.id === caseId ? { ...x, plan, ...(sets.length ? { sets } : {}) } : x)) }, slots: plan.tree ? T.leaves(plan.tree).length : 0, pads: plan.pads?.length ?? 0, dock: dock.length, unnamed };
}
/** Plan entfernen, die Collections bleiben zugeordnet */
export function dropPlan(ws: Workspace, caseId: string): Workspace {
  if (!casesOf(ws).some((c) => c.id === caseId && c.plan)) return ws;
  return { ...ws, scenarios: casesOf(ws).map((c) => { if (c.id !== caseId) return c; const { plan: _p, ...rest } = c; return rest; }) }; // eslint-disable-line @typescript-eslint/no-unused-vars
}
/** A535 (P2): Plan und Collections genau so setzen, wie der Editor im kleinen Bild sie zeigt */
export function setPlan(ws: Workspace, caseId: string, plan: CasePlan | undefined, sets: readonly string[]): Workspace {
  if (!casesOf(ws).some((c) => c.id === caseId)) return ws;
  return { ...ws, scenarios: casesOf(ws).map((c) => { if (c.id !== caseId) return c; const { plan: _p, sets: _s, ...rest } = c; return { ...rest, ...(sets.length ? { sets: [...sets] } : {}), ...(plan ? { plan } : {}) }; }) }; // eslint-disable-line @typescript-eslint/no-unused-vars
}
