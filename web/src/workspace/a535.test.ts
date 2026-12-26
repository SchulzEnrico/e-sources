/** A535 (F-290, P2): Plan eines Case im kleinen Bild; dazu kurze Adressen im Tooltip */
import { describe, expect, it } from 'vitest';
import { portalStore } from './a503.help';
import { caseDesk } from './caseDeskId';
import * as E from './planEdit';
import { tipUrl } from './tipUrl';
import * as T from './tree';
import type { Workspace } from './types';
import { type Action, reducer } from './useWorkspace';
import { viewOf } from './workspace';

const { setup, base, bm, reread, merge } = portalStore;
const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
const at = (d: E.Draft) => E.slotIds(d).map((id) => d.slots[id] ?? []);
const rect = (d: E.Draft, set: string) => T.rects(d.tree).get(E.slotOf(d, set)!)!;
const start = (...sets: string[]) => E.draftOf(undefined, sets);

describe('A535 Aufteilung wählen', () => {
  it('ohne Plan beginnt der Entwurf wie beim Aufrufen: gleich große Slots, ohne Collection ein freier', () => { expect(at(start('a', 'b', 'c'))).toEqual([['a'], ['b'], ['c']]); expect(at(start())).toEqual([[]]); expect(E.planOf(start(), undefined)).toBeUndefined(); });
  it('jede Vorlage hat eigene Plätze und wird wiedererkannt', () => { for (const t of E.TEMPLATES) { const d = E.applyTemplate(start('a'), t.id, ['a']); expect(E.templateOf(d)).toBe(t.id); expect(E.slotIds(d)).toHaveLength(T.leaves(t.tree).length); expect(at(d)[0]).toEqual(['a']); } });
  it('kleiner und wieder größer: nichts geht verloren, was nicht passt, kommt zurück', () => {
    const sets = ['a', 'b', 'c', 'd']; let d = E.applyTemplate(start(...sets), 'cols2', sets); expect(at(d)).toEqual([['a'], ['b']]); d = E.applyTemplate(d, 'grid4', sets); expect(at(d)).toEqual([['a'], ['b'], ['c'], ['d']]);
  });
  it('Main Stage zieht mit ihrer Collection um, fällt sie heraus, gibt es keine', () => { const s = ['a', 'b', 'c']; const d = E.setStage(start(...s), E.slotOf(start(...s), 'b')!); const x = E.applyTemplate(d, 'left1', s); expect(x.slots[x.stage!]).toEqual(['b']); expect(E.applyTemplate(d, 'one', s).stage).toBeUndefined(); });
});
describe('A535 Collections in die Slots', () => {
  const d = E.applyTemplate(start('a', 'b', 'c'), 'left1', ['a', 'b', 'c']); const s = (x: string) => E.slotOf(d, x)!;
  it('Mitte tauscht, nie entsteht dabei ein Stack', () => { expect(at(E.place(d, 'a', s('c'), 'center'))).toEqual([['c'], ['b'], ['a']]); expect(at(E.place(d, 'neu', s('b'), 'center'))).toEqual([['a'], ['neu'], ['c']]); });
  it('Rand legt einen neuen Slot an, der alte fällt weg, wenn er leer wird', () => { const x = E.place(d, 'c', s('a'), 'bottom'); expect(T.leaves(x.tree)).toHaveLength(3); expect(rect(x, 'c')).toMatchObject({ x: 0, y: 0.5, w: 0.5 }); expect(rect(x, 'b').h).toBe(1); expect(T.leaves(E.place(d, 'neu', s('a'), 'left').tree)).toHaveLength(4); });
  it('Main Stage bleibt bei der Collection, die andockt', () => { const x = E.place(E.setStage(d, s('c')), 'c', s('a'), 'left'); expect(x.slots[x.stage!]).toEqual(['c']); });
  it('Stack nur ausdrücklich, höchstens 5, nach vorn holen', () => {
    let x = E.place(d, 'b', s('a'), 'stack'); expect(at(x)).toEqual([['a', 'b'], [], ['c']]); x = E.place(x, 'b', s('a'), 'center'); expect(at(x)[0]).toEqual(['b', 'a']);
    for (const n of ['1', '2', '3']) x = E.place(x, n, s('a'), 'stack'); expect(E.canPlace(x, 'c', s('a'), 'stack')).toBe(false); expect(E.place(x, 'c', s('a'), 'stack')).toBe(x);
    // Aus einem Stack in die Mitte eines anderen: nur die beiden vorderen tauschen
    expect(at(E.place(x, 'a', s('c'), 'center')).slice(0, 3)).toEqual([['b', 'c', '1', '2', '3'], [], ['a']]);
  });
  it('auf sich selbst passiert nichts', () => { for (const z of ['center', 'left', 'stack'] as const) expect(E.place(d, 'a', s('a'), z)).toBe(d); });
  it('ohne Ziel: gewählter freier Slot, sonst erster freier, sonst ein neuer, bei 12 ist Schluss', () => {
    const f = E.takeOut(d, 'b'); expect(E.addTo(f, 'x', s('a'))!.slot).toBe(s('b')); let g = d; for (let i = 0; i < 9; i++) g = E.addTo(g, `n${i}`)!.draft; expect(T.leaves(g.tree)).toHaveLength(E.PLAN_SLOTS); expect(E.addTo(g, 'zu viel')).toBeNull(); expect(E.placed(g)).toHaveLength(12);
  });
  it('teilen, entfernen, tauschen', () => { const r = E.split(d, s('a'), 'col'); expect(at(r.draft)).toContainEqual([]); expect(E.removeSlot(r.draft, r.slot).slots).toEqual(d.slots); expect(E.placed(E.removeSlot(d, s('a')))).toEqual(['b', 'c']); expect(E.removeSlot(start('a'), 's1').slots).toEqual({ s1: ['a'] }); const w = E.swapSlots(d, s('a'), s('b')); expect(rect(w, 'b')).toEqual(rect(d, 'a')); });
});
describe('A535 Trennlinien', () => {
  it('jede Teilung hat genau eine Linie, ziehen ändert beide Seiten, die Mindestgröße hält', () => {
    const d = E.applyTemplate(start('a', 'b', 'c'), 'left1', ['a', 'b', 'c']); const l = E.lines(d.tree); expect(l.map((x) => [x.edge, x.x, x.y, x.len])).toEqual(expect.arrayContaining([['right', 0.5, 0, 1], ['bottom', 0.5, 0.5, 0.5]])); expect(l).toHaveLength(2);
    const v = l.find((x) => x.edge === 'right')!; const x = E.moveLine(d, v, 0.2); expect(rect(x, 'a').w).toBeCloseTo(0.7); expect(rect(x, 'c').x).toBeCloseTo(0.7); expect(rect(E.moveLine(d, v, 0.9), 'b').w).toBeCloseTo(E.PLAN_MIN.w); expect(E.moveLine(E.moveLine(d, v, 0.9), v, 0.1)).toEqual(E.moveLine(d, v, 0.9));
    for (const t of E.TEMPLATES) expect(E.lines(t.tree).length).toBeLessThanOrEqual(T.leaves(t.tree).length - 1);
  });
  it('Zeiger: am Rand die Seite, sonst die Mitte', () => { expect([E.zoneAt(0.1, 0.5), E.zoneAt(0.9, 0.4), E.zoneAt(0.5, 0.05), E.zoneAt(0.5, 0.95), E.zoneAt(0.5, 0.5)]).toEqual(['left', 'right', 'top', 'bottom', 'center']); });
});
describe('A535 Speichern und Aufrufen', () => {
  const mit = (): Workspace => { let w = run(bm(base(), 4), { type: 'caseAdd', id: 'c', space: '', name: 'Bewerbung' }); ['a', 'b', 'd'].forEach((id, i) => { w = run(w, { type: 'portalSet', edit: { k: 'new', id, name: `Thema ${id}` } }, { type: 'portalSet', edit: { k: 'sources', id, ids: [`b${i}`] } }); }); return w; };
  it('der Case geht genau so auf, freie Slots fallen weg, der Plan übersteht Laden und Abgleich', () => {
    const w0 = mit(); let d = E.applyTemplate(start('a', 'b'), 'left1r3', ['a', 'b']); d = E.setStage(d, E.slotOf(d, 'a')!); expect(E.emptySlots(d)).toHaveLength(2);
    const w = run(w0, { type: 'casePlanSet', caseId: 'c', plan: E.planOf(d, undefined), sets: ['a', 'b'] }); expect(reread(w).scenarios).toEqual(w.scenarios); expect(merge(w0, w, w0).scenarios[0]!.plan).toEqual(w.scenarios[0]!.plan);
    const o = run(w, { type: 'caseOpen', caseId: 'c', setup, max: 4 }); const v = viewOf(o, { ...setup, win: caseDesk('c') }); expect(v.slots.map((x) => [x.panels.map((p) => p.set), +x.rect.w.toFixed(2), x.rect.h])).toEqual([[['a'], 0.6, 1], [['b'], 0.4, 1]]);
    expect(o.deskNotes?.[caseDesk('c')]?.stage?.area).toBe(v.slots[0]!.id);
  });
  it('Pads im Plan bleiben, zurück heißt genau der alte Stand', () => {
    const pads = [{ sheets: ['x'], place: { x: 0, y: 0, w: 0.3, h: 0.3 } }]; expect(E.planOf(start('a'), pads)!.pads).toEqual(pads); const w = mit(); const x = run(w, { type: 'casePlanSet', caseId: 'c', plan: E.planOf(start('a'), undefined), sets: ['a'] }, { type: 'casePlanSet', caseId: 'c', sets: [] });
    expect(x.scenarios).toEqual(w.scenarios); expect(run(w, { type: 'casePlanSet', caseId: 'weg', sets: ['a'] })).toBe(w);
  });
  it('eine herausgenommene Collection steht auch im Entwurf nicht mehr', () => expect(at(E.draftOf(E.planOf(start('a', 'b'), undefined), ['b']))).toEqual([[], ['b']]));
});
describe('A535 Adresse im Tooltip', () => {
  it('Codes und Kennungen hinter ? und # erscheinen nicht', () => { expect(tipUrl('https://web.example.de/profil/pd/?state=de21&code=69f5')).toBe('https://web.example.de/profil/pd/ …'); expect(tipUrl('https://a.de/#x')).toBe('https://a.de/ …'); expect(tipUrl('https://a.de/b')).toBe('https://a.de/b'); expect(tipUrl(`https://a.de/${'x'.repeat(200)}`)).toHaveLength(80); });
});
