/** A537 (F-290, P4 und P5): Stammplatz einer Collection */
import { describe, expect, it } from 'vitest';
import { portalStore } from './a503.help';
import { caseDesk } from './caseDeskId';
import { homeFromDesk, homeOf, homeRect, insertHome, parseHome, treeWithHomes, whereOf } from './homePlace';
import * as E from './planEdit';
import { noteSetup } from './move';
import { joinTwins } from './setNames';
import * as T from './tree';
import type { SetHome, Workspace } from './types';
import { type Action, reducer } from './useWorkspace';
import { STACK_MAX, viewOf } from './workspace';

const { setup, base, reread, merge } = portalStore;
const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
const tpl = (id: E.TemplateId) => E.TEMPLATES.find((t) => t.id === id)!.tree;
/** n-ter Platz der Vorlage in Lesereihenfolge */
const home = (id: E.TemplateId, n: number): SetHome => homeOf(tpl(id), T.readingOrder(tpl(id))[n - 1]!)!;
const sets = (homes: Record<string, SetHome | undefined>) => Object.entries(homes).map(([id, h]) => ({ id, name: `Thema ${id}`, sources: [], tidy: true as const, ...(h ? { home: h } : {}) }));
/** Desk mit einem Portal und diesen Collections */
const desk = (homes: Record<string, SetHome | undefined>): Workspace => { const w = base(); return noteSetup(reread({ ...w, panels: w.panels.slice(0, 1).map((p) => ({ ...p, tabs: [{ id: 't', url: 'https://da.example/' }], activeTab: 't' })), layouts: {}, portalSets: sets(homes) }), setup); };
const open = (w: Workspace, id: string, max = 4) => run(w, { type: 'portalSetOpen', setup, id, max });
const at = (w: Workspace, id: string, s = setup) => { const v = viewOf(w, s); const slot = v.slots.find((x) => x.panels.some((p) => p.set === id)); return slot && T.rects(v.tree).get(slot.id)!; };
const near = (r: T.FRect | undefined, x: number, y: number, w: number, h: number) => { expect(r).toBeDefined(); for (const [a, b] of [[r!.x, x], [r!.y, y], [r!.w, w], [r!.h, h]] as const) expect(a).toBeCloseTo(b, 2); };
const count = (w: Workspace) => viewOf(w, setup).slots.length;

describe('A537 Platz merken', () => {
  it('Aufteilung und Platz bleiben beim Speichern, Namen der Plätze werden s1, s2 …', () => { const h = home('left1', 3); expect(h.slot).toBe('s3'); expect(T.leaves(h.tree).sort()).toEqual(['s1', 's2', 's3']); near(homeRect(h), 0.5, 0.5, 0.5, 0.5); const w = run(desk({ a: undefined }), { type: 'portalSet', edit: { k: 'home', id: 'a', home: h } }); expect(reread(w).portalSets![0]!.home).toEqual(h); });
  it('Ein ganzer Desk ist kein Stammplatz, Kaputtes fällt weg, die Collection bleibt', () => {
    expect(homeOf({ id: 'x' }, 'x')).toBeUndefined(); for (const v of [null, 1, {}, { tree: tpl('cols2') }, { tree: tpl('cols2'), slot: 'weg' }, { tree: { dir: 'row' }, slot: 's1' }]) expect(parseHome(v)).toBeUndefined();
    const w = desk({ a: undefined }); expect(reread({ ...w, portalSets: [{ ...w.portalSets![0]!, home: { tree: { id: 's1' }, slot: 's1' } }] }).portalSets![0]).toMatchObject({ id: 'a' });
  });
  it('Namen wie h1 oder ~1 in fremden Dateien verdrehen nichts', () => { const t: T.Node = { dir: 'row', sizes: [0.3, 0.3, 0.4], children: [{ id: 's2' }, { id: 's3' }, { id: 's1' }] }; near(homeRect(homeOf(t, 's1')), 0.6, 0, 0.4, 1); });
  it('Kein Stammplatz nimmt ihn weg, ohne Wirkung bleibt der Stand derselbe', () => { const w = desk({ a: home('cols2', 1) }); const x = run(w, { type: 'portalSet', edit: { k: 'home', id: 'a' } }); expect(x.portalSets![0]).not.toHaveProperty('home'); expect(run(x, { type: 'portalSet', edit: { k: 'home', id: 'a' } }).portalSets).toBe(x.portalSets); });
  it('Lage in Worten', () => { const n = (id: E.TemplateId, i: number) => { const w = whereOf(homeRect(home(id, i))!); return `${w.x}/${w.y}`; }; expect([n('cols2', 1), n('cols2', 2), n('rows2', 2), n('left1', 3), n('cols3', 2), n('left1r3', 3)]).toEqual(['left/', 'right/', '/bottom', 'right/bottom', 'center/', 'right/middle']); });
  it('Andere Aufteilung: der Platz wandert zum nächsten', () => { near(homeRect(E.nearestHome(tpl('grid4'), homeRect(home('left1', 3))!)), 0.5, 0.5, 0.5, 0.5); near(homeRect(E.nearestHome(tpl('cols2'), homeRect(home('grid6', 6))!)), 0.5, 0, 0.5, 1); });
});

describe('A537 Aufrufen am freien Desk', () => {
  it('legt einen neuen Slot genau dort an', () => {
    near(at(open(desk({ a: home('cols2', 1) }), 'a'), 'a'), 0, 0, 0.5, 1); near(at(open(desk({ a: home('rows2', 2) }), 'a'), 'a'), 0, 0.5, 1, 0.5);
    near(at(open(desk({ a: home('cols3', 3) }), 'a'), 'a'), 2 / 3, 0, 1 / 3, 1); near(at(open(desk({ a: home('left1r3', 1) }), 'a'), 'a'), 0, 0, 0.6, 1);
  });
  it('Ecke: teilt den Slot an dieser Seite, die andere Seite bleibt', () => { let w = open(desk({ l: home('cols2', 1), a: home('grid4', 2) }), 'l'); w = open(w, 'a'); near(at(w, 'a'), 0.5, 0, 0.5, 0.5); near(at(w, 'l'), 0, 0, 0.5, 1); });
  it('Mitte zwischen zwei Slots', () => { const w = open(open(desk({ l: home('cols2', 1), a: home('cols3', 2) }), 'l'), 'a'); near(at(w, 'a'), 1 / 3, 0, 1 / 3, 1); });
  it('liegt dort schon ein Slot, kommt sie darin nach vorn, was dort lag, bleibt dahinter', () => { const w = open(open(desk({ a: home('cols2', 2), b: home('cols2', 2) }), 'a'), 'b'); expect(count(w)).toBe(2); const s = viewOf(w, setup).slots.find((x) => x.panels.length === 2)!; expect(s.front.set).toBe('b'); expect(s.panels.map((p) => p.set).sort()).toEqual(['a', 'b']); });
  it('geht vor dem letzten Slot; ohne Stammplatz gilt der letzte wie bisher', () => {
    let w = open(desk({ a: undefined, x: home('cols2', 1) }), 'x'); const left = viewOf(w, setup).slots.find((s) => s.front.set === 'x')!.id; w = run(w, { type: 'portalSetAt', setup, id: 'a', spot: { win: '', area: left } }); const shut = run(w, { type: 'remove', setup, id: w.panels.find((p) => p.set === 'a')!.id });
    near(at(open(shut, 'a'), 'a'), 0, 0, 0.5, 1); near(at(open(run(shut, { type: 'portalSet', edit: { k: 'home', id: 'a', home: home('cols2', 2) } }), 'a'), 'a'), 0.5, 0, 0.5, 1);
  });
  it('schon offen: bleibt liegen, wo sie ist', () => { const w = open(desk({ a: home('cols2', 1) }), 'a'); const x = run(w, { type: 'portalSet', edit: { k: 'home', id: 'a', home: home('cols2', 2) } }); expect(open(x, 'a').layouts).toEqual(x.layouts); });
  it('empfohlene Zahl erreicht: nächster Slot, wenn er ungefähr passt, sonst Dock wie bisher', () => {
    const w = open(desk({ l: home('cols2', 1), a: home('grid4', 2), c: home('left1r3', 3) }), 'l'); const x = open(w, 'a', 2); expect(count(x)).toBe(2); near(at(x, 'a'), 0.5, 0, 0.5, 1);
    const y = open(w, 'c', 2); expect(at(y, 'c')).toBeUndefined(); expect(viewOf(y, setup).dock.some((p) => p.set === 'c')).toBe(true);
  });
  it('voller Stack wird nie überfüllt', () => { let w = desk(Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`c${i}`, home('cols2', 2)]))); for (let i = 0; i < 7; i++) w = open(w, `c${i}`); expect(viewOf(w, setup).slots.every((s) => s.panels.length <= STACK_MAX)).toBe(true); expect(new Set(w.panels.flatMap((p) => p.set || [])).size).toBe(7); });
  it('mehr als sieben Seiten: der Rest liegt im selben Stack', () => { const w = desk({ a: home('cols2', 2) }); const x = open({ ...w, portalSets: [{ ...w.portalSets![0]!, seen: Array.from({ length: 9 }, (_, i) => `https://s${i}.example/`) }] }, 'a'); const s = viewOf(x, setup).slots.filter((q) => q.panels.some((p) => p.set === 'a')); expect(s).toHaveLength(1); expect(s[0]!.panels).toHaveLength(2); near(at(x, 'a'), 0.5, 0, 0.5, 1); });
  it('jede Vorlage auf jedem Desk: gültiger Baum, kein Slot verschwindet', () => { for (const a of E.TEMPLATES) for (const b of E.TEMPLATES.filter((t) => t.id !== 'one')) for (const leaf of T.leaves(b.tree)) { const r = insertHome(a.tree, 'neu', T.rects(b.tree).get(leaf)!); expect(T.isNode(r.tree)).toBe(true); expect(T.leaves(r.tree).sort()).toEqual([...T.leaves(a.tree), 'neu'].sort()); for (const q of T.rects(r.tree).values()) expect(Math.min(q.w, q.h)).toBeGreaterThan(0.03); } });
});

describe('A537 Vom Desk, im Case, im Abgleich', () => {
  it('„Jetzigen Platz nehmen“: der Slot, in dem sie liegt; allein am Desk oder geschlossen geht es nicht', () => { const w = open(desk({ a: home('grid4', 4), b: undefined }), 'a'); near(homeRect(homeFromDesk(w, setup, 'a')), at(w, 'a')!.x, at(w, 'a')!.y, at(w, 'a')!.w, at(w, 'a')!.h); expect(homeFromDesk(w, setup, 'b')).toBeUndefined(); });
  const call = (w: Workspace) => run(w, { type: 'caseOpen', caseId: 'k', setup, max: 6 });
  const kase = (w: Workspace, plan?: E.Draft): Workspace => ({ ...w, scenarios: [{ id: 'k', name: 'Case', space: '', color: undefined, sets: ['a', 'b', 'c'], ...(plan ? { plan: E.planOf(plan) } : {}) } as unknown as Workspace['scenarios'][number]] });
  const own = { ...setup, win: caseDesk('k') };
  it('Case mit Plan: der Plan gilt, nicht der Stammplatz; einzeln nachgeholt gilt der Stammplatz nur für Collections außerhalb des Plans', () => {
    const w = kase(desk({ a: home('cols2', 2), b: undefined, c: undefined, d: home('cols2', 1) }), E.applyTemplate(E.draftOf(undefined, ['a', 'b', 'c']), 'left1', ['a', 'b', 'c'])); const x = call(w); near(at(x, 'a', own), 0, 0, 0.5, 1);
    const y = run(x, { type: 'portalSetOpen', setup: own, id: 'd', max: 6 }); expect(at(y, 'd', own)!.x).toBeCloseTo(0, 2);
  });
  it('Case ohne Plan: Stammplatz gilt, die übrigen teilen sich den Rest; Bild und Editor zeigen dasselbe', () => {
    const w = kase(desk({ a: undefined, b: home('cols2', 1), c: undefined })); near(at(call(w), 'b', own), 0, 0, 0.5, 1);
    const mine = w.portalSets!; const d = E.draftOf(undefined, ['a', 'b', 'c'], mine); near(T.rects(d.tree).get(E.slotOf(d, 'b')!), 0, 0, 0.5, 1); near(T.rects(E.evenTree(mine)!).get('b'), 0, 0, 0.5, 1);
  });
  it('ohne Stammplätze bleibt alles gleich groß', () => { const f = (l: string[]) => T.standard(l, 2, 2, 'landscape'); expect(treeWithHomes(['a', 'b', 'c'], new Map(), f)).toEqual(f(['a', 'b', 'c'])); });
  it('kommt beim Zusammenführen und Zusammenlegen gleicher Namen mit', () => {
    const w = desk({ a: undefined }); const h = home('left1', 2); const m = merge(w, w, run(w, { type: 'portalSet', edit: { k: 'home', id: 'a', home: h } })); expect(m.portalSets![0]!.home).toEqual(h);
    const s = sets({ a: undefined, b: h }).map((x) => ({ ...x, name: 'Gleich' })); expect(joinTwins({ ...w, portalSets: s }).portalSets).toMatchObject([{ id: 'a', home: h }]);
  });
});
