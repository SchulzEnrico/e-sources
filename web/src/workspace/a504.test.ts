/** A504 (F-290 S9): Cases rufen benannte Portale zusammen auf, S9a–S9h im Doc A503 */
import { describe, expect, it } from 'vitest';
import { portalStore } from './a503.help';
import { callCase, casesOfSet, setsOfCase } from './caseSets';
import { layoutsOf } from './deskLayouts';
import { groupsOf } from './groups';
import { desksOfSet, panelsOfSet } from './portalSets';
import type { Workspace } from './types';
import { type Action, reducer } from './useWorkspace';
import { viewOf } from './workspace';

const { setup, base, bm, reread, merge } = portalStore;
const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
const call = { setup, max: 9 };
/** Case „Bewerbung“ mit drei benannten Portalen zu je zwei Seiten */
const mit = (): Workspace => {
  let w = run(bm(base(), 6), { type: 'spaceAdd', id: 'sp', name: 'Privat' }, { type: 'caseAdd', id: 'c', space: 'sp', name: 'Bewerbung' });
  ['a', 'b', 'd'].forEach((id, i) => { w = run(w, { type: 'portalSet', edit: { k: 'new', id, name: `Thema ${id}` } }, { type: 'portalSet', edit: { k: 'sources', id, ids: [`b${i * 2}`, `b${i * 2 + 1}`] } }, { type: 'caseSet', caseId: 'c', set: id, on: true }); });
  return w;
};
const ruf = (w: Workspace, more: Partial<typeof call & { layout: string; near: string }> = {}) => run(w, { type: 'casePick', win: '', caseId: 'c', call: { ...call, ...more } });
const da = (w: Workspace) => ['a', 'b', 'd'].map((id) => panelsOfSet(w, id, '').length);

describe('A504 zuordnen (S9a)', () => {
  it('Haken setzen und wegnehmen, doppelt schadet nicht, Unbekanntes zählt nicht', () => {
    let w = mit(); expect(setsOfCase(w, w.scenarios[0]!).map((s) => s.id)).toEqual(['a', 'b', 'd']); expect(casesOfSet(w, 'a').map((c) => c.name)).toEqual(['Bewerbung']);
    expect(run(w, { type: 'caseSet', caseId: 'c', set: 'a', on: true }).scenarios).toBe(w.scenarios); expect(run(w, { type: 'caseSet', caseId: 'c', set: 'gibtesnicht', on: true }).scenarios).toBe(w.scenarios);
    for (const id of ['a', 'b', 'd']) w = run(w, { type: 'caseSet', caseId: 'c', set: id, on: false }); expect(w.scenarios[0]).not.toHaveProperty('sets');
  });
  it('Portal gelöscht: fehlt im Case, „Rückgängig“ bringt es auch dort zurück', () => {
    const w = mit(); const set = w.portalSets![1]!; const x = run(w, { type: 'portalSet', edit: { k: 'delete', id: 'b' } }); expect(setsOfCase(x, x.scenarios[0]!).map((s) => s.id)).toEqual(['a', 'd']); expect(da(ruf(x))).toEqual([1, 0, 1]);
    const y = run(x, { type: 'portalSet', edit: { k: 'back', set, at: 1 } }); expect(setsOfCase(y, y.scenarios[0]!)).toHaveLength(3);
  });
  it('umbenennen, speichern, laden und abgleichen behalten die Zuordnung', () => {
    const w = run(mit(), { type: 'caseEdit', id: 'c', name: 'Stelle' }); expect(w.scenarios[0]!.sets).toEqual(['a', 'b', 'd']); expect(reread(w).scenarios[0]!.sets).toEqual(['a', 'b', 'd']);
    expect(merge(w, run(w, { type: 'caseSet', caseId: 'c', set: 'd', on: false }), w).scenarios[0]!.name).toBe('Stelle');
  });
});
describe('A504 aufrufen', () => {
  it('ohne Layout (S9d): alle Portale mit ihren Seiten kommen dazu, die übrigen bleiben', () => {
    const w0 = mit(); const r = callCase(w0, '', 'c', call); expect(r).toMatchObject({ sets: ['a', 'b', 'd'], pages: 6, away: 0, waits: false, switched: null });
    const w = ruf(w0); expect(da(w)).toEqual([1, 1, 1]); expect(panelsOfSet(w, 'b')[0]!.tabs).toHaveLength(2); expect(w.activeCase).toEqual({ '': 'c' }); for (const p of w0.panels) expect(w.panels.some((x) => x.id === p.id)).toBe(true);
    const again = ruf(w); expect(again.panels).toHaveLength(w.panels.length); expect(callCase(w, '', 'c', call).pages).toBe(0);
  });
  it('voller Desk (S9e): auf verschiedene Slots verteilt, zuerst der aktive', () => {
    const w0 = mit(); const v = viewOf(w0, setup); const n = v.slots.length; const w = ruf(w0, { max: n, near: v.slots[1]!.id }); const at = viewOf(w, setup).slots.map((s) => s.panels.filter((p) => p.set).length);
    expect(viewOf(w, setup).slots).toHaveLength(n); expect(at).toEqual([1, 2]); expect(viewOf(w, setup).slots[1]!.panels.find((p) => p.set)!.set).toBe('a');
  });
  it('genau ein Layout (S9b): erst wechseln, dann öffnen, das alte Layout bleibt unberührt', () => {
    let w = mit(); const alt = layoutsOf(w, '').active; w = run(w, { type: 'layoutAdd', win: '', setup, from: 'even', name: 'Neu' }); const neu = layoutsOf(w, '').active; w = run(w, { type: 'layoutCase', win: '', layout: neu, caseId: 'c', on: true }, { type: 'layoutSwitch', win: '', id: alt });
    const x = ruf(w); expect(layoutsOf(x, '').active).toBe(neu); expect(da(x)).toEqual([1, 1, 1]); const back = run(x, { type: 'layoutSwitch', win: '', id: alt }); expect(da(back)).toEqual([0, 0, 0]);
    // zurück im Layout des Cases liegen sie noch da, nichts doppelt
    expect(da(ruf(back))).toEqual([1, 1, 1]);
  });
  it('mehrere Layouts (S9c): warten, bis eins gewählt ist; ist eins aktiv, kommen sie dort dazu', () => {
    let w = mit(); const alt = layoutsOf(w, '').active; const ids: string[] = [];
    for (const name of ['Eins', 'Zwei']) { w = run(w, { type: 'layoutAdd', win: '', setup, from: 'even', name }); ids.push(layoutsOf(w, '').active); w = run(w, { type: 'layoutCase', win: '', layout: ids.at(-1)!, caseId: 'c', on: true }); }
    expect(da(ruf(w))).toEqual([1, 1, 1]);
    const z = run(w, { type: 'layoutSwitch', win: '', id: alt }); const r = callCase(z, '', 'c', call); expect(r).toMatchObject({ waits: true, sets: [] }); expect(r.offer).toHaveLength(2); expect(da(r.ws)).toEqual([0, 0, 0]);
    const y = ruf(z, { layout: ids[0] }); expect(layoutsOf(y, '').active).toBe(ids[0]); expect(da(y)).toEqual([1, 1, 1]);
    expect(layoutsOf(ruf(z, { layout: alt }), '').active).toBe(alt); // ein fremdes Layout zählt nicht
  });
  it('liegt schon auf einem anderen Desk (S9f): bleibt dort', () => {
    let w = run(mit(), { type: 'portalSetOpen', setup, id: 'a', max: 9 }); const id = panelsOfSet(w, 'a')[0]!.id;
    w = { ...w, windows: [...w.windows, { id: 'd2', name: 'Desk 2' }], panels: w.panels.map((p) => (p.id === id ? { ...p, win: 'd2' } : p)) } as Workspace;
    expect(callCase(w, '', 'c', call).away).toBe(1); const x = ruf(w); expect(desksOfSet(x, 'a')).toEqual(['d2']); expect(da(x)).toEqual([0, 1, 1]);
  });
  it('Gruppe des Cases (S9g): seine Portale gehören dazu', () => {
    let w = mit(); w = run(w, { type: 'groupAdd', desk: '', id: 'g', name: 'Fokus', panels: [w.panels[0]!.id] }, { type: 'caseGroup', caseId: 'c', group: 'g' }); const x = ruf(w); const g = groupsOf(x, '').find((y) => y.id === 'g')!;
    for (const id of ['a', 'b', 'd']) expect(g.panels).toContain(panelsOfSet(x, id)[0]!.id); expect(g.panels).toContain(w.panels[0]!.id);
  });
  it('abwählen (S9h): Offenes bleibt offen', () => { const w = ruf(mit()); const x = run(w, { type: 'casePick', win: '', caseId: null, call }); expect(x.activeCase).toBeUndefined(); expect(da(x)).toEqual([1, 1, 1]); });
  it('im Stapel nach hinten gerutscht: ein Aufruf holt es nach vorn', () => {
    const w0 = mit(); const v = viewOf(w0, setup); let w = ruf(w0, { max: v.slots.length }); for (const p of w0.panels) w = run(w, { type: 'stackFront', setup, id: p.id }); const x = ruf(w, { max: v.slots.length });
    for (const s of Object.values(Object.values(x.layouts)[0]!.areas)) expect(x.panels.find((p) => p.id === s.front)!.set).toBeTruthy();
  });
});
