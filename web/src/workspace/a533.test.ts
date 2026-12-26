/** A533 (F-290, Doc A531): Plan am Case, Aufrufen als eigener Desk, Vom Desk übernehmen, Case schließen; dazu Platz im Dock (F-292) */
import { describe, expect, it, vi } from 'vitest';
import { portalStore } from './a503.help';
import { caseDesk, isCaseDesk } from './caseDeskId';
import { caseIsOpen, closeCase, openCase, takePlan } from './caseOpen';
import { parsePlan, planSets } from './casePlan';
import { createView } from './notes';
import { createPad, padWith, padsOn, placeOf } from './pads';
import { panelsOfSet } from './portalSets';
import * as T from './tree';
import type { Workspace } from './types';
import { type Action, reducer } from './useWorkspace';
import { windowName } from './windows';
import { layoutKey } from './screen';
import { newPanel, setArrangement, toDock, viewOf } from './workspace';

const { setup, base, bm, reread, merge } = portalStore;
const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
const D = caseDesk('c'); const am = { ...setup, win: D };
const mit = (): Workspace => {
  let w = run(bm(base(), 8), { type: 'spaceAdd', id: 'sp', name: 'Privat' }, { type: 'caseAdd', id: 'c', space: 'sp', name: 'Bewerbung' });
  ['a', 'b', 'd', 'e'].forEach((id, i) => { w = run(w, { type: 'portalSet', edit: { k: 'new', id, name: `Thema ${id}` } }, { type: 'portalSet', edit: { k: 'sources', id, ids: [`b${i * 2}`, `b${i * 2 + 1}`] } }); if (id !== 'e') w = run(w, { type: 'caseSet', caseId: 'c', set: id, on: true }); });
  return w;
};
const open = (w: Workspace, max = 4) => run(w, { type: 'caseOpen', caseId: 'c', setup, max });
const slots = (w: Workspace, s = am) => viewOf(w, s).slots.map((x) => x.panels.map((p) => p.set));
const frei = (w: Workspace) => ({ p: w.panels.filter((p) => !p.win), l: w.layouts[layoutKey(setup)], pads: padsOn(w, '') });
/** Desk mit a groß links, rechts oben b mit d dahinter, rechts unten e */
const liegt = (w: Workspace): Workspace => {
  const ps = ['a', 'b', 'd', 'e'].map((s) => ({ ...newPanel(`Thema ${s}`), id: `p${s}`, set: s }));
  const tree: T.Node = { dir: 'row', sizes: [0.7, 0.3], children: [{ id: 'x' }, { dir: 'col', sizes: [0.25, 0.75], children: [{ id: 'y' }, { id: 'z' }] }] };
  return setArrangement({ ...w, panels: ps }, setup, { tree, areas: { x: { id: 'x', panels: ['pa'], front: 'pa' }, y: { id: 'y', panels: ['pd', 'pb'], front: 'pb' }, z: { id: 'z', panels: ['pe'], front: 'pe' } } });
};
describe('A533 Case als eigener Desk (P6)', () => {
  it('eigene Portale mit allen Seiten, der freie Desk bleibt Zeichen für Zeichen gleich', () => {
    const w0 = run(mit(), { type: 'portalSetOpen', setup, id: 'a', max: 9 }); const vor = frei(w0); const w = open(w0);
    expect(frei(w)).toEqual(vor); expect(slots(w)).toEqual([['a'], ['b'], ['d']]); for (const id of ['a', 'b', 'd']) expect(panelsOfSet(w, id, D)[0]!.tabs).toHaveLength(2);
    expect(windowName(w, D)).toBe('Bewerbung'); expect(w.activeCase).toMatchObject({ [D]: 'c' }); expect(w.deskSpaces?.[D]).toBe('sp');
  });
  it('zweimal aufrufen: derselbe Desk, so wie er verlassen wurde', () => {
    let w = open(mit()); const p = panelsOfSet(w, 'b', D)[0]!.id; w = run(w, { type: 'portalDock', setup: am, id: p }); const r = openCase(w, 'c', setup, 4)!; expect(r).toMatchObject({ already: true, pages: 0, win: D });
    const x = open(w); expect(x.panels).toEqual(w.panels); expect(viewOf(x, am).dock.map((q) => q.id)).toEqual([p]);
  });
  it('mehr Collections als Platz: der Rest liegt im Dock, nichts stapelt sich', () => { const w = open(mit(), 2); expect(slots(w)).toEqual([['a'], ['b']]); expect(viewOf(w, am).dock.map((p) => p.set)).toEqual(['d']); });
  it('Case ohne Collection und Pad öffnet nichts', () => { const w = run(base(), { type: 'spaceAdd', id: 'sp', name: 'P' }, { type: 'caseAdd', id: 'c', space: 'sp', name: 'Leer' }); expect(openCase(w, 'c', setup, 4)).toBeNull(); expect(open(w).windows).toEqual(w.windows); });
  it('speichern und laden behalten den Desk, Umbenennen gilt an beiden Stellen', () => {
    const w = open(mit()); const x = reread(w); expect(caseIsOpen(x, 'c')).toBe(true); expect(slots(x)).toEqual(slots(w));
    const y = run(x, { type: 'renameWindow', win: D, name: 'Stelle' }); expect(y.scenarios[0]!.name).toBe('Stelle'); expect(y.windows.find((v) => v.id === D)!.name).toBe('Stelle');
  });
});
describe('A533 Plan (P2, P7, P8)', () => {
  it('vom Desk übernehmen und genau so wieder öffnen', () => {
    const w0 = liegt(mit()); const r = takePlan(w0, 'c', setup)!; expect(r).toMatchObject({ slots: 3, pads: 0, dock: 0, unnamed: 0 }); const w1 = run(w0, { type: 'casePlan', caseId: 'c', setup });
    expect(planSets(w1.scenarios[0]!.plan)).toEqual(['a', 'b', 'd', 'e']); expect(w1.scenarios[0]!.sets).toEqual(['a', 'b', 'd', 'e']);
    const w = open(w1); expect(slots(w)).toEqual([['a'], ['b', 'd'], ['e']]); expect(viewOf(w, am).slots.map((s) => s.rect)).toEqual(viewOf(w0, setup).slots.map((s) => s.rect)); expect(viewOf(w, am).slots[1]!.front.set).toBe('b');
  });
  it('verschieben ändert den Plan nicht, erst erneutes Übernehmen', () => {
    const w1 = run(liegt(mit()), { type: 'casePlan', caseId: 'c', setup }); const w = run(open(w1), { type: 'distribute', setup: am }); expect(w.scenarios[0]!.plan).toEqual(w1.scenarios[0]!.plan);
    expect(run(w, { type: 'casePlan', caseId: 'c', setup: am }).scenarios[0]!.plan).not.toEqual(w1.scenarios[0]!.plan);
  });
  it('kleiner Bildschirm: Überzähliges im Dock, Plan unverändert', () => {
    const w1 = run(liegt(mit()), { type: 'casePlan', caseId: 'c', setup }); const klein = { ...setup, cls: 'small' as const, lines: 1 as const }; const w = run(w1, { type: 'caseOpen', caseId: 'c', setup: klein, max: 2 });
    expect(slots(w, { ...klein, win: D })).toEqual([['a'], ['b', 'd']]); expect(viewOf(w, { ...klein, win: D }).dock.map((p) => p.set)).toEqual(['e']); expect(w.scenarios[0]!.plan).toEqual(w1.scenarios[0]!.plan);
    expect(slots(run(w, { type: 'seen', setup: am }))).toEqual([['a'], ['b', 'd'], ['e']]); // größerer Bildschirm danach: wieder der ganze Plan
  });
  it('gelöschte oder abgewählte Collection fehlt, der Nachbar übernimmt die Fläche', () => {
    const w1 = run(liegt(mit()), { type: 'casePlan', caseId: 'c', setup }); expect(slots(open(run(w1, { type: 'portalSet', edit: { k: 'delete', id: 'e' } })))).toEqual([['a'], ['b', 'd']]); expect(slots(open(run(w1, { type: 'caseSet', caseId: 'c', set: 'a', on: false })))).toEqual([['b', 'd'], ['e']]);
  });
  it('Portal ohne eigenen Namen fehlt im Plan und wird gezählt', () => { const w = liegt(mit()); const x = { ...w, panels: w.panels.map((p) => (p.id === 'pa' ? { ...p, set: undefined, name: 'Portal 1', tabs: [{ id: 't', url: 'https://x.de/' }], activeTab: 't' } : p)) } as Workspace; expect(takePlan(x, 'c', setup)).toMatchObject({ slots: 2, unnamed: 1 }); });
  it('laden, abgleichen, entfernen, rückgängig', () => {
    vi.useFakeTimers({ now: 1e12 }); const w0 = liegt(mit()); vi.setSystemTime(1e12 + 5000); const w = run(w0, { type: 'casePlan', caseId: 'c', setup }); vi.useRealTimers(); expect(reread(w).scenarios[0]!.plan).toEqual(w.scenarios[0]!.plan); expect(merge(w0, w, w0).scenarios[0]!.plan).toEqual(w.scenarios[0]!.plan);
    const x = run(w, { type: 'casePlan', caseId: 'c' }); expect(x.scenarios[0]).not.toHaveProperty('plan'); expect(x.scenarios[0]!.sets).toHaveLength(4);
  });
  it('kaputte Pläne fallen weg', () => { for (const v of [null, 1, {}, { tree: { id: 's1' }, slots: {} }, { tree: 5, slots: { s1: ['a'] } }, { pads: [{ sheets: [] }] }]) expect(parsePlan(v)).toBeUndefined(); expect(parsePlan({ tree: { id: 's1' }, slots: { s1: ['a', 'a', 3] } })).toEqual({ tree: { id: 's1' }, slots: { s1: ['a'] } }); });
});
describe('A533 Pads im Case (P11)', () => {
  const pads = () => { const w = liegt(mit()); return createView(w, 'block', 'Fragen', { makeId: () => 'n1' }).ws; };
  it('dasselbe Sheet liegt am freien Desk und im Case, beide bleiben beim Laden', () => {
    let w = pads(); w = createPad(w, '', ['n1'], { id: 'q', place: { x: 0.5, y: 0.1, w: 0.3, h: 0.6 } }).ws; const w1 = run(w, { type: 'casePlan', caseId: 'c', setup }); expect(w1.scenarios[0]!.plan!.pads).toHaveLength(1);
    const x = reread(open(w1)); expect(padsOn(x, '').map((p) => p.sheets)).toEqual([['n1']]); const q = padsOn(x, D)[0]!; expect(q.sheets).toEqual(['n1']); expect(placeOf(x, D, q.id)).toEqual({ x: 0.5, y: 0.1, w: 0.3, h: 0.6 });
    expect(padWith(x, 'n1')!.desk).toBe(''); expect(padWith(x, 'n1', D)!.desk).toBe(D); const z = run(x, { type: 'padClose', id: q.id }); expect(z.noteViews!.some((v) => v.id === 'n1')).toBe(true); expect(padsOn(z, '')).toHaveLength(1);
  });
});
describe('A533 Case schließen (P16)', () => {
  it('Portale, Pads und Anordnung gehen mit, der freie Desk und der Plan bleiben', () => {
    const w0 = run(liegt(mit()), { type: 'casePlan', caseId: 'c', setup }); const vor = frei(w0); const w = run(open(w0), { type: 'returnAll', win: D }); expect(frei(w)).toEqual(vor); expect(w.windows).toEqual(w0.windows); expect(w.scenarios).toEqual(w0.scenarios);
    expect(JSON.stringify([w.layouts, w.winSetup, w.deskSpaces, w.activeCase, w.setSlots, w.padDesks, w.deskNotes])).not.toContain(D); expect(slots(open(w))).toEqual([['a'], ['b', 'd'], ['e']]);
  });
  it('ein gewöhnlicher Desk geht weiter zurück auf den Main Desk', () => { expect(isCaseDesk('d2')).toBe(false); const w = mit(); expect(closeCase(w, 'd2')).toBe(w); });
});
describe('A533 Dock: zurück an den alten Platz', () => {
  it('gleiche Aufteilung: alter Platz und alte Größe, auch nach dem Laden', () => { const w = liegt(mit()); const vor = viewOf(w, setup).slots.map((s) => [s.id, s.rect, s.front.id]); const x = reread(toDock(w, setup, ['pa'])!); expect(viewOf(x, setup).slots).toHaveLength(2); const y = run(x, { type: 'stackFront', setup, id: 'pa' }); expect(viewOf(y, setup).slots.map((s) => [s.id, s.rect, s.front.id])).toEqual(vor); expect(viewOf(y, setup).arrangement).not.toHaveProperty('dockWas'); });
  it('inzwischen umgebaut: wie bisher am größten Slot', () => { const w = run(toDock(liegt(mit()), setup, ['pa'])!, { type: 'swap', setup, a: 'pb', b: 'pe' }); expect(viewOf(run(w, { type: 'stackFront', setup, id: 'pa' }), setup).slots).toHaveLength(3); });
});
