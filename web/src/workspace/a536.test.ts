/** A536 (F-290, P11): Pads mit eigenem Platz im Plan eines Case und auf seinem Desk */
import { describe, expect, it, vi } from 'vitest';
import { portalStore } from './a503.help';
import { caseDesk } from './caseDeskId';
import { parsePlan, planSize } from './casePlan';
import * as E from './planEdit';
import * as T from './tree';
import type { CasePlan, Workspace } from './types';
import { type Action, reducer } from './useWorkspace';
import { tiledPlace, toDock, viewOf } from './workspace';

const { setup, base, bm, reread, merge } = portalStore;
const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
const at = (d: E.Draft) => E.slotIds(d).map((id) => d.slots[id] ?? []);
const start = (...sets: string[]) => E.draftOf(undefined, sets);
const W = caseDesk('c'); const here = { ...setup, win: W };
const mit = (): Workspace => { let w = run(bm(base(), 4), { type: 'caseAdd', id: 'c', space: '', name: 'Bewerbung' }); ['a', 'b', 'd'].forEach((id, i) => { w = run(w, { type: 'portalSet', edit: { k: 'new', id, name: `Thema ${id}` } }, { type: 'portalSet', edit: { k: 'sources', id, ids: [`b${i}`] } }); }); return w; };
/** Links Collection a, rechts oben Pad, rechts unten Collection b */
const entwurf = () => E.addPad(E.removeSlot(E.takeOut(E.applyTemplate(start('a', 'b'), 'left1', ['a', 'b']), 'b'), 's3'), 'n1', 's2')!.draft;
const offen = (d = entwurf(), sets = ['a', 'b'], size = setup) => run(mit(), { type: 'casePlanSet', caseId: 'c', plan: E.planOf(d), sets, make: { id: 'n1', kind: 'block', name: 'Notizen' } }, { type: 'caseOpen', caseId: 'c', setup: size, max: 4 });

describe('A536 Pads im Entwurf', () => {
  const d = E.addPad(E.takeOut(E.applyTemplate(start('a', 'b', 'c'), 'left1', ['a', 'b', 'c']), 'c'), 'n1')!.draft; const s = (x: string) => E.slotOf(d, x)!;
  it('ein neues Pad nimmt den freien Platz', () => { expect(at(d)).toEqual([['a'], ['b'], ['@1']]); expect(d.pads!['@1']!.sheets).toEqual(['n1']); });
  it('Mitte tauscht Slot und Pad, die Main Stage geht mit ihrer Collection mit', () => { const x = E.place(E.setStage(d, s('a')), '@1', s('a'), 'center'); expect(at(x)).toEqual([['@1'], ['b'], ['a']]); expect(x.slots[x.stage!]).toEqual(['a']); });
  it('ein Pad kommt nie in einen Stack, und keine Collection zu einem Pad', () => {
    expect(E.canPlace(d, '@1', s('a'), 'stack')).toBe(false); expect(E.canPlace(d, 'a', s('@1'), 'stack')).toBe(false); const st = E.place(d, 'b', s('a'), 'stack'); expect(E.canPlace(st, '@1', s('a'), 'center')).toBe(false); expect(E.canPlace(st, 'b', s('@1'), 'center')).toBe(false);
  });
  it('am Rand ein neuer Platz, die Main Stage kann kein Pad sein', () => { const x = E.place(d, '@1', s('a'), 'left'); expect(at(x)).toEqual([['@1'], ['a'], ['b']]); expect(E.setStage(d, s('@1'))).toBe(d); });
  it('eine Collection aus der Ablage auf einem Pad lässt es schweben, nichts geht verloren', () => { const x = E.place(d, 'c', s('@1'), 'center'); expect(at(x)[2]).toEqual(['c']); expect(E.padsIn(x)).toHaveLength(1); expect(E.planOf(x)!.pads![0]!.slot).toBeUndefined(); });
  it('Sheets: höchstens einmal je Case, vorn wählen, das letzte nimmt das Pad mit', () => {
    expect(E.addPad(d, 'n1')).toBeNull(); let x = E.addPadSheet(d, '@1', 'n2'); expect(E.addPadSheet(x, '@1', 'n2')).toBe(x); x = E.frontSheet(x, '@1', 'n2'); expect(x.pads!['@1']!.active).toBe('n2');
    x = E.dropPadSheet(x, '@1', 'n2'); expect(x.pads!['@1']).toMatchObject({ sheets: ['n1'], active: 'n1' }); x = E.dropPadSheet(x, '@1', 'n1'); expect(x.pads).toBeUndefined(); expect(at(x)[2]).toEqual([]);
  });
  it('schweben: an derselben Stelle, der Platz ist frei', () => { const x = E.floatOut(d, '@1'); expect(at(x)[2]).toEqual([]); expect(x.pads!['@1']!.place).toEqual(T.rects(d.tree).get(s('@1'))); });
  it('andere Aufteilung: Pads bleiben in der Reihenfolge, was nicht passt, schwebt', () => { const x = E.applyTemplate(d, 'cols2', ['a', 'b', 'c']); expect(at(x)).toEqual([['a'], ['b']]); expect(E.padsIn(x)).toHaveLength(1); });
  it('mehr als zwölf Pads nimmt der Plan nicht', () => { let x: E.Draft = start('a'); for (let i = 0; i < 12; i++) { const r = E.addPad(x, `n${i}`); x = r ? E.floatOut(r.draft, `@${i + 1}`) : x; } expect(E.padsIn(x)).toHaveLength(12); expect(E.addPad(x, 'zu viel')).toBeNull(); });
});
describe('A536 Gespeicherter Plan', () => {
  it('der Platz steht am Pad, hin und zurück gleich, `place` bleibt für ältere Geräte', () => {
    const p = E.planOf(entwurf())!; expect(p.pads).toEqual([{ sheets: ['n1'], active: 'n1', place: { x: 0.5, y: 0, w: 0.5, h: 1 }, slot: 's2' }]); expect(parsePlan(JSON.parse(JSON.stringify(p)))).toEqual(p); expect(E.planOf(E.draftOf(p, ['a']))).toEqual(p); expect(planSize(p)).toEqual({ slots: 1, pads: 1 });
  });
  it('ein Platz ohne Pad und ohne Collection fällt weg, zwei Pads auf einem Platz gibt es nicht', () => {
    const tree = { dir: 'row' as const, children: [{ id: 'x' }, { id: 'y' }], sizes: [0.5, 0.5] };
    expect(parsePlan({ tree, slots: { x: ['a'] }, pads: [] })!.tree).toEqual({ id: 'x' }); const p = parsePlan({ tree, slots: { x: ['a'] }, pads: [{ sheets: ['1'], slot: 'y' }, { sheets: ['2'], slot: 'y' }, { sheets: ['3'], slot: 'x' }] })!; expect(p.pads!.map((q) => q.slot)).toEqual(['y', undefined, undefined]);
  });
  it('Pläne aus A533 bis A535 bleiben, wie sie sind', () => { const alt: CasePlan = { tree: { id: 's1' }, slots: { s1: ['a'] }, pads: [{ sheets: ['x'], place: { x: 0, y: 0, w: 0.3, h: 0.3 } }] }; expect(parsePlan(alt)).toEqual(alt); expect(E.planOf(E.draftOf(alt, ['a']))).toEqual(alt); });
});
describe('A536 Auf dem Desk', () => {
  const pad = (w: Workspace) => w.pads!.find((p) => p.desk === W)!;
  it('Aufrufen: Slot und Pad nebeneinander, nichts liegt übereinander', () => {
    const o = offen(); const v = viewOf(o, here); expect(v.slots.map((s) => [s.panels[0]!.set, s.rect.w])).toEqual([['a', 0.5]]); expect(v.pads).toEqual([{ id: `pad-${pad(o).id}`, pad: pad(o).id, rect: { x: 0.5, y: 0, w: 0.5, h: 1 } }]); expect(tiledPlace(o, W, pad(o).id)).toEqual(v.pads[0]!.rect); expect(viewOf(reread(o), here).pads).toEqual(v.pads);
  });
  it('Kante ziehen ändert beide, tauschen geht zwischen Slot und Pad', () => {
    const o = offen(); const v = viewOf(o, here); const t = T.resizeEdge(v.tree!, v.slots[0]!.id, 'right', 0.2, { w: 0.1, h: 0.1 }); const a = viewOf(run(o, { type: 'setLayout', setup: here, tree: t }), here); expect(a.slots[0]!.rect.w).toBeCloseTo(0.7); expect(a.pads[0]!.rect.x).toBeCloseTo(0.7);
    const b = viewOf(run(o, { type: 'drop', setup: here, id: v.pads[0]!.id, target: v.slots[0]!.id, zone: 'center' }), here); expect(b.pads[0]!.rect.x).toBe(0); expect(b.slots[0]!.rect.x).toBe(0.5);
  });
  it('ins Dock und zurück: der Nachbar füllt die Lücke, danach liegt das Pad wieder an seinem Platz', () => {
    const o = offen(); const d = run(o, { type: 'padDock', id: pad(o).id, on: true }); expect(viewOf(d, here).slots[0]!.rect.w).toBe(1); expect(viewOf(d, here).pads).toEqual([]); expect(viewOf(run(d, { type: 'padDock', id: pad(o).id, on: false }), here).pads).toEqual(viewOf(o, here).pads);
  });
  it('schweben und wieder fest', () => {
    const o = offen(); const id = pad(o).id; const f = run(o, { type: 'padPlace', desk: W, id, place: { x: 0.2, y: 0.2, w: 0.3, h: 0.3 } }); expect(viewOf(f, here).pads).toEqual([]); expect(f.padDesks![W]!.places[id]).toMatchObject({ x: 0.2 });
    const v = viewOf(run(f, { type: 'padTile', setup: here, id, near: viewOf(f, here).slots[0]!.id, side: 'left' }), here); expect(v.pads[0]!.rect).toEqual({ x: 0, y: 0, w: 0.5, h: 1 });
  });
  it('das letzte Portal bleibt neben dem Pad stehen, aus dem Dock geht nichts verloren', () => {
    const o = offen(entwurf(), ['a']); expect(toDock(o, here, [viewOf(o, here).slots[0]!.front.id])).toBeNull(); const v = viewOf(o, here); const only = { ...o, layouts: { ...o.layouts, [v.key]: { ...v.arrangement!, tree: { id: v.pads[0]!.id }, areas: {}, dock: [v.slots[0]!.front.id] } } }; const x = viewOf(only, here); expect(x.slots).toHaveLength(1); expect(x.dock).toEqual([]); expect(x.pads).toHaveLength(1);
  });
  it('Plan nur mit Pads: daneben ein leerer Slot', () => { const d = E.addPad(start(), 'n1')!.draft; const v = viewOf(offen(d, []), here); expect(v.pads).toHaveLength(1); expect(v.slots).toHaveLength(1); });
  it('kleiner Bildschirm: Main Stage und erste Plätze bleiben, das Pad liegt im Dock', () => {
    const klein = { ...setup, cls: 'phone' as typeof setup.cls }; const o = offen(entwurf(), ['a', 'b'], klein); const v = viewOf(o, { ...klein, win: W }); if (v.spec.capacity === 1) { expect(pad(o).docked).toBe(true); expect(v.slots).toHaveLength(1); } else expect(v.pads).toHaveLength(1);
  });
  it('„Vom Desk übernehmen“ hält den festen Platz, „Rückgängig“ nimmt ein leeres neues Sheet wieder weg', () => {
    const o = offen(); const t = run(o, { type: 'casePlan', caseId: 'c', setup: here }).scenarios[0]!.plan!; expect(t.pads![0]).toMatchObject({ sheets: ['n1'], place: { x: 0.5, y: 0, w: 0.5, h: 1 } }); expect(T.leaves(t.tree!)).toContain(t.pads![0]!.slot);
    vi.useFakeTimers(); vi.setSystemTime(1000); const w0 = mit(); vi.setSystemTime(5000); /* beim Abgleich zählt der spätere Stand */ const w = run(w0, { type: 'casePlanSet', caseId: 'c', plan: E.planOf(entwurf()), sets: ['a'], make: { id: 'n1', kind: 'todo', name: 'To-do Bewerbung' } }); expect(w.noteViews!.some((v) => v.id === 'n1' && v.name === 'To-do Bewerbung')).toBe(true); expect(reread(w).scenarios).toEqual(w.scenarios); expect(merge(w0, w, w0).scenarios).toEqual(w.scenarios); vi.useRealTimers();
    expect(run(w, { type: 'casePlanSet', caseId: 'c', sets: ['a'], drop: 'n1' }).noteViews ?? []).not.toContainEqual(expect.objectContaining({ id: 'n1' }));
  });
});
