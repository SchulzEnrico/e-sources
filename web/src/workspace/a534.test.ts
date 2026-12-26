/** A534 (F-290, P16): Rasten des Scrollbuttons „Case“, freier Desk, Fokus nach dem Wechsel */
import { describe, expect, it } from 'vitest';
import { portalStore } from './a503.help';
import { caseDesk } from './caseDeskId';
import { offFilter } from './afterWork';
import { searchCases } from './cases';
import { FREE_STOP, caseStops, freeDeskOf, noteTurn, stopHere, turnedHere } from './caseWheel';
import * as T from './tree';
import { type Action, reducer } from './useWorkspace';
import { newPanel } from './workspace';
import type { Workspace } from './types';

const { setup, base, bm, reread, merge } = portalStore;
const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
const C = caseDesk('c'), E = caseDesk('e');
const mit = (): Workspace => {
  let w = run(bm(base(), 4), { type: 'spaceAdd', id: 'sp', name: 'Privat' }, { type: 'caseAdd', id: 'c', space: 'sp', name: 'Bewerbung' }, { type: 'caseAdd', id: 'e', space: 'sp', name: 'Alltag' });
  for (const [i, id] of ['c', 'e'].entries()) w = run(w, { type: 'portalSet', edit: { k: 'new', id: `s${id}`, name: `Thema ${id}` } }, { type: 'portalSet', edit: { k: 'sources', id: `s${id}`, ids: [`b${i}`] } }, { type: 'caseSet', caseId: id, set: `s${id}`, on: true });
  return w;
};
const open = (w: Workspace, ...ids: string[]) => run(w, ...ids.map((caseId): Action => ({ type: 'caseOpen', caseId, setup, max: 4 })));
const ids = (w: Workspace, here = '', last = '', off?: (d: string) => boolean) => caseStops(w, here, last, off).map((s) => s.id);
const zweiter = (w: Workspace): Workspace => ({ ...w, windows: [...w.windows, { id: 'd2', name: 'Desk 2' }], panels: [...w.panels, { ...newPanel('X'), id: 'x', win: 'd2' }] });

describe('A534 Scrollbutton für Cases', () => {
  it('ohne offenen Case gibt es nichts umzuschalten, auch wenn Cases angelegt sind', () => expect(ids(zweiter(mit()))).toEqual([]));
  it('zuerst der freie Desk, dann die offenen Cases in der Reihenfolge des Öffnens', () => { expect(ids(open(mit(), 'e', 'c'))).toEqual([FREE_STOP, E, C]); expect(ids(reread(open(mit(), 'c')))).toEqual([FREE_STOP, C]); });
  it('gewählte Raste', () => { expect(stopHere('')).toBe(FREE_STOP); expect(stopHere('d2')).toBe(FREE_STOP); expect(stopHere(C)).toBe(C); });
  it('mehrere freie Desks: der gezeigte, sonst der zuletzt gezeigte, sonst Main Desk', () => {
    const w = open(zweiter(mit()), 'c'); expect(ids(w)).toEqual([FREE_STOP, C]);
    expect(freeDeskOf(w, 'd2', '')).toBe('d2'); expect(freeDeskOf(w, C, 'd2')).toBe('d2'); expect(freeDeskOf(w, C, 'weg')).toBe(''); expect(freeDeskOf(w, C, E)).toBe(''); expect(caseStops(w, C, 'd2')[0]!.win).toBe('d2');
  });
  it('Feierabend blendet Cases aus, den gezeigten nie', () => { const w = open(mit(), 'c', 'e'); expect(ids(w, '', '', (d) => d === C)).toEqual([FREE_STOP, E]); expect(ids(w, C, '', (d) => d === C)).toEqual([FREE_STOP, C, E]); expect(ids(w, '', '', () => true)).toEqual([]); });
  it('geschlossener Case fällt aus dem Rad, der offene Desk eines gelöschten bleibt erreichbar', () => { const w = open(mit(), 'c', 'e'); expect(ids(run(w, { type: 'returnAll', win: C }))).toEqual([FREE_STOP, E]); expect(ids({ ...w, scenarios: w.scenarios.filter((c) => c.id !== 'e') })).toEqual([FREE_STOP, C, E]); expect(caseStops({ ...w, scenarios: [] }, C, '').every((s) => !s.case)).toBe(true); });
  it('Fokus bleibt nur nach einer eigenen Drehung am Rad', () => { noteTurn(null); expect(turnedHere(C)).toBe(false); noteTurn(C, 1000); expect(turnedHere(C, 2000)).toBe(true); expect(turnedHere('', 2000)).toBe(false); expect(turnedHere(C, 9000)).toBe(false); noteTurn(null); });
});
describe('A534 Case ohne Space', () => {
  it('anlegen, speichern, aufrufen, suchen – ganz ohne Space', () => {
    let w = run(bm(base(), 2), { type: 'caseAdd', id: 'x', space: '', name: 'Bewerbung' }, { type: 'portalSet', edit: { k: 'new', id: 's', name: 'Jobsuche' } }, { type: 'portalSet', edit: { k: 'sources', id: 's', ids: ['b0'] } }, { type: 'caseSet', caseId: 'x', set: 's', on: true });
    expect(reread(w).scenarios).toMatchObject([{ id: 'x', space: '', sets: ['s'] }]); w = open(w, 'x'); expect(ids(w)).toEqual([FREE_STOP, caseDesk('x')]); expect(w.deskSpaces).toBeUndefined();
    expect(searchCases(w, 'bewerb')).toMatchObject([{ c: { id: 'x' } }]);
  });
  it('Space später zuordnen und wieder lösen: der offene Desk zieht mit, Feierabend blendet ihn dann aus', () => {
    let w = open(run(mit(), { type: 'spaceAdd', id: 'fa', name: 'Firma' }, { type: 'caseEdit', id: 'c', space: '' }), 'c'); expect(w.deskSpaces?.[C]).toBeUndefined();
    w = run(w, { type: 'caseEdit', id: 'c', space: 'fa' }); expect(w.deskSpaces?.[C]).toBe('fa'); expect(offFilter({ ...w, afterWork: { off: true } }, 0)?.desk(C)).toBe(true);
    w = run(w, { type: 'caseEdit', id: 'c', space: '' }); expect(w.deskSpaces?.[C]).toBeUndefined(); expect(offFilter({ ...w, afterWork: { off: true } }, 0)?.desk(C)).toBe(false);
  });
  it('zwei Geräte: Case ohne Space übersteht den Abgleich', () => { const a = mit(); const b = run(a, { type: 'caseAdd', id: 'x', space: '', name: 'Neu' }); expect(merge(a, b, a).scenarios.map((c) => c.id)).toContain('x'); });
});
describe('A534 Anfasser an jeder Kreuzung', () => {
  const L = (id: string): T.Node => ({ id }); const S = (dir: 'row' | 'col', ...children: T.Node[]): T.Node => ({ dir, sizes: children.map(() => 1 / children.length), children });
  const at = (n: T.Node) => T.junctions(n).map((j) => [j.id, j.corner, +j.px.toFixed(2), +j.py.toFixed(2)]);
  const min = { w: 0.05, h: 0.05 } as unknown as T.Min;
  it('links eins, rechts zwei (Enricos Desk) und die drei gedrehten Fälle: immer genau einer', () => {
    expect(at(S('row', L('a'), S('col', L('b'), L('c'))))).toEqual([['b', 'bl', 0.5, 0.5]]);
    expect(at(S('row', S('col', L('b'), L('c')), L('a')))).toEqual([['b', 'br', 0.5, 0.5]]);
    expect(at(S('col', L('a'), S('row', L('b'), L('c'))))).toEqual([['b', 'tr', 0.5, 0.5]]);
    expect(at(S('col', S('row', L('b'), L('c')), L('a')))).toEqual([['b', 'br', 0.5, 0.5]]);
  });
  it('Kreuz aus vier: einer, versetzte Reihen: an jeder Stelle einer, eine Reihe: keiner', () => {
    expect(at(S('row', S('col', L('a'), L('b')), S('col', L('c'), L('d'))))).toHaveLength(1); expect(at(S('row', L('a'), L('b'), L('c')))).toEqual([]); expect(T.junctions(null)).toEqual([]); expect(T.junctions(L('a'))).toEqual([]);
    expect(at(S('row', { dir: 'col', sizes: [0.3, 0.7], children: [L('a'), L('b')] }, S('col', L('c'), L('d'))))).toHaveLength(2);
  });
  it('drei Spalten mit geteilter Mitte und rechts: jede Kreuzung hat einen', () => expect(at(S('row', L('a'), S('col', L('b'), L('c')), S('col', L('d'), L('e'))))).toHaveLength(2));
  it('ein Zug ändert alle anliegenden zugleich', () => {
    const n = S('row', L('a'), S('col', L('b'), L('c'))); const j = T.junctions(n)[0]!; const r = T.rects(T.resizeCross(n, j.id, { x: j.x, dx: -0.1, y: j.y, dy: 0.2 }, min));
    expect(r.get('a')!.w).toBeCloseTo(0.4); expect(r.get('b')).toMatchObject({ x: expect.closeTo(0.4), h: expect.closeTo(0.7) }); expect(r.get('c')).toMatchObject({ x: expect.closeTo(0.4), y: expect.closeTo(0.7) });
  });
});
