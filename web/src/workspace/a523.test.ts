/** A523 (F-290, Doc A521 M3–M8): Collection in einem festen Slot öffnen, umziehen, Slot merken */
import { describe, expect, it } from 'vitest';
import { portalStore } from './a503.help';
import { undoDeskDrop } from './deskDrag';
import * as DD from './deviceDesks';
import { noteSetup } from './move';
import * as PP from './portalPlace';
import { panelsOfSet } from './portalSets';
import type { Workspace } from './types';
import { type Action, reducer } from './useWorkspace';
import { NEW_AREA, areaOf, stackFull, viewOf } from './workspace';

const { setup, base, bm, reread } = portalStore; const two = { ...setup, win: 'w2' };
const run = (w: Workspace, ...a: Action[]) => a.reduce(reducer, w);
const slots = (w: Workspace, s = setup) => viewOf(w, s).slots;
const at = (w: Workspace, id: string, s = setup) => { const p = panelsOfSet(w, id, s.win ?? '')[0]; return p ? areaOf(viewOf(w, s), p.id) : null; };
const front = (w: Workspace, area: string) => slots(w).find((s) => s.id === area)!.front;
/** zwei Slots, Collection „s“ mit n Seiten, noch zu */
const start = (n = 2) => { let w = noteSetup(bm(base(), n), setup); w = run(w, { type: 'portalSet', edit: { k: 'new', id: 's', name: 'Jobsuche' } }, { type: 'portalSet', edit: { k: 'sources', id: 's', ids: w.bookmarks.map((b) => b.id) } }); return { w, a: slots(w)[0]!.id, b: slots(w)[1]!.id }; };
const put = (w: Workspace, area: string, more = {}) => reducer(w, { type: 'portalSetAt', setup, id: 's', spot: { win: '', area }, ...more });
/** dazu ein zweiter Desk mit einem Portal */
const desk2 = (w: Workspace) => noteSetup({ ...w, windows: [{ id: 'w2', name: 'Desk 2' }], panels: [...w.panels, { id: 'x', name: 'Portal 9', win: 'w2', tabs: [{ id: 'xt' }], activeTab: 'xt' }] }, two);

describe('A523 Collection im gewählten Slot', () => {
  it('geht mit allen Seiten in genau diesem Slot auf, was dort lag, bleibt dahinter', () => {
    for (const k of ['a', 'b'] as const) { const s = start(); const n = put(s.w, s[k]); expect(at(n, 's')).toBe(s[k]); expect(front(n, s[k]).tabs.map((t) => t.url)).toEqual(['https://seite0.example/', 'https://seite1.example/']); expect(slots(n)).toHaveLength(2); expect(slots(n).find((x) => x.id === s[k])!.panels).toHaveLength(2); }
  });
  it('mehr als sieben Seiten: zweites Portal im selben Slot', () => { const { w, a } = start(12); const n = put(w, a); expect(slots(n).find((s) => s.id === a)!.panels).toHaveLength(3); expect(panelsOfSet(n, 's').map((p) => p.tabs.length)).toEqual([7, 5]); expect(front(n, a).name).toBe('Jobsuche'); });
  it('voller Slot: nichts wird verdrängt', () => { let { w, a } = start(); while (!stackFull(w, setup, a)) w = reducer(w, { type: 'add', setup, area: a }); expect(PP.placeSet(w, setup, 's', { win: '', area: a })).toBeNull(); expect(put(w, a).panels).toBe(w.panels); });
  it('schon in diesem Slot: kommt nach vorn, nur Fehlendes geht auf', () => {
    const { w, a } = start(); let n = put(w, a); const ids = panelsOfSet(n, 's').map((p) => p.id); n = run(n, { type: 'add', setup, area: a }); expect(front(n, a).set).not.toBe('s');
    const r = PP.placeSet(n, setup, 's', { win: '', area: a })!; expect(r.pages).toBe(0); expect(r.undo).toBeUndefined(); n = put(n, a); expect(front(n, a).set).toBe('s'); expect(panelsOfSet(n, 's').map((p) => p.id)).toEqual(ids);
  });
  it('in einem anderen Slot: zieht um, „Rückgängig“ bringt sie zurück', () => {
    const { w, a, b } = start(); const n = put(w, a); const r = PP.placeSet(n, setup, 's', { win: '', area: b })!; const m = put(n, b);
    expect(at(m, 's')).toBe(b); expect(panelsOfSet(m, 's')).toHaveLength(1); expect(at(undoDeskDrop(m, r.undo!), 's')).toBe(a);
  });
  it('neuer Slot: das leere Portal weicht, benutzte bleiben', () => {
    const { w } = start(); const had = new Set(w.panels.map((p) => p.id)); const n = reducer(w, { type: 'addArea', setup, side: 'right' }); const fresh = n.panels.find((p) => !had.has(p.id))!; const area = areaOf(viewOf(n, setup), fresh.id)!;
    const m = put(n, area, { drop: fresh.id }); expect(m.panels.some((p) => p.id === fresh.id)).toBe(false); expect(at(m, 's')).toBe(area); expect(slots(m)).toHaveLength(3);
    const used = reducer(n, { type: 'setUrl', id: fresh.id, url: 'https://da.example/' }); expect(put(used, area, { drop: fresh.id }).panels.some((p) => p.id === fresh.id)).toBe(true);
  });
  it('eigener neuer Slot aus dem Cockpit', () => { const { w } = start(); const n = put(w, NEW_AREA); expect(slots(n)).toHaveLength(3); expect(slots(n).find((s) => s.id === at(n, 's'))!.panels).toHaveLength(1); });
  it('„Neue Collection“: leeres Portal mit Namen, Doppeltes nicht', () => {
    const { w, a } = start(); const n = reducer(w, { type: 'portalSetNew', setup, id: 'n', name: ' Reise ', spot: { win: '', area: a } }); expect(front(n, a)).toMatchObject({ name: 'Reise', set: 'n' }); expect(n.portalSets).toHaveLength(2);
    expect(reducer(n, { type: 'portalSetNew', setup, id: 'm', name: 'reise', spot: { win: '', area: a } })).toBe(n);
  });
});
describe('A523 andere Desks', () => {
  it('zieht vom anderen Desk hierher, der alte Desk bleibt offen, „Rückgängig“ stellt beide her', () => {
    const { w, a } = start(); let n = desk2(w); n = reducer(n, { type: 'portalSetAt', setup: two, id: 's', spot: { win: 'w2', area: slots(n, two)[0]!.id } }); n = reducer(n, { type: 'remove', id: 'x' });
    expect(PP.whereIs(n, 's', setup, a)).toEqual({ at: 'desk', win: 'w2' });
    const r = PP.placeSet(n, setup, 's', { win: '', area: a }, { blank: 'leer' })!; const m = put(n, a, { blank: 'leer' }); expect(at(m, 's')).toBe(a); expect(m.windows).toHaveLength(1);
    const u = undoDeskDrop(m, r.undo!); expect(panelsOfSet(u, 's').map((p) => p.win)).toEqual(['w2']); expect(u.panels.some((p) => p.id === 'leer')).toBe(false);
  });
  it('aus dem Cockpit in einen Slot des anderen Desks', () => { const { w } = start(); const n0 = desk2(w); const area = slots(n0, two)[0]!.id; const n = reducer(n0, { type: 'portalSetAt', setup, id: 's', spot: { win: 'w2', area } }); expect(at(n, 's', two)).toBe(area); expect(panelsOfSet(n, 's', '')).toHaveLength(0); });
  it('Ziele: jeder Slot jedes Desks, dazu je Desk ein neuer', () => { const t = PP.setTargets(desk2(start().w), setup, 's'); expect(t.filter((x) => x.win === '').length).toBe(3); expect(t.filter((x) => x.win === 'w2').length).toBe(2); expect(t.every((x) => !x.disabled)).toBe(true); });
});
describe('A523 gemerkter Slot (M7, M8)', () => {
  const closed = (w: Workspace) => panelsOfSet(w, 's').reduce((n, p) => reducer(n, { type: 'remove', id: p.id }), w);
  it('„Aufrufen“ öffnet dort, wo sie zuletzt lag, auch nach dem Neuladen', () => {
    for (const k of ['a', 'b'] as const) { const s = start(); const n = reread(closed(put(s.w, s[k]))); expect(n.setSlots).toEqual({ '': { s: s[k] } }); expect(at(reducer(n, { type: 'portalSetOpen', setup, id: 's', max: 9 }), 's')).toBe(s[k]); }
  });
  it('Slot weg: E-Sources wählt den Platz wie bisher', () => { const { w, a } = start(); let n = closed(put(w, a)); for (const p of slots(n).find((s) => s.id === a)!.panels) n = reducer(n, { type: 'remove', id: p.id }); expect(at(reducer(n, { type: 'portalSetOpen', setup, id: 's', max: 9 }), 's')).toBeTruthy(); });
  it('Umziehen merkt den neuen Slot, ein Case nutzt ihn', () => {
    const { w, a, b } = start(); let n = closed(put(put(w, a), b)); expect(n.setSlots![''].s).toBe(b);
    n = { ...n, spheres: [{ id: 'sp', name: 'Privat' }], scenarios: [{ id: 'c', name: 'Bewerbung', space: 'sp', sets: ['s'] }] } as Workspace;
    expect(at(reducer(n, { type: 'casePick', win: '', caseId: 'c', call: { setup, max: 9, near: a } }), 's')).toBe(b);
  });
  it('gehört zum Desk dieses Geräts, gelöschte Collections fallen heraus', () => {
    const { w, a } = start(); const n = { ...put(w, a), deskOwner: 'mac' }; expect(DD.face(n, 'win').setSlots).toBeUndefined(); expect(DD.face(DD.face(n, 'win'), 'mac').setSlots).toEqual(n.setSlots);
    expect(reread(reducer(n, { type: 'portalSet', edit: { k: 'delete', id: 's' } })).setSlots).toBeUndefined();
  });
});
