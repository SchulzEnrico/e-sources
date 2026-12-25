/** A524 (F-290, F-285): gleiche Collections zusammenlegen, Umbenennen überall, ⌘Z nach dem Umziehen, Name des Gast-Schlüssels */
import { describe, expect, it } from 'vitest';
import { portalStore } from './a503.help';
import { undoDeskDrop } from './deskDrag';
import { mergeSynced } from './deviceMerge';
import { guestTokenUrl } from './gist';
import * as LU from './layoutUndo';
import { noteSetup } from './move';
import { panelsOfSet, setOf } from './portalSets';
import { carrySets, joinTwins, spreadNames } from './setNames';
import type { DeskSet, PanelMeta, Workspace } from './types';
import { type Action, movedBy, reducer } from './useWorkspace';
import { areaOf, viewOf } from './workspace';

const { setup, base, bm, reread } = portalStore;
const pn = (id: string, name: string, more: Partial<PanelMeta> = {}): PanelMeta => ({ id, name, tabs: [{ id: `${id}-t`, url: `https://${id}.example/` }], activeTab: `${id}-t`, ...more });
const pack = (...panels: PanelMeta[]): DeskSet => ({ f: { ...base(), panels } as unknown as DeskSet['f'] });
const rename = (id: string, name: string): Action => ({ type: 'portalSet', edit: { k: 'name', id, name } });
const zwei = (): Workspace => ({ ...base(), panels: [pn('a', 'ES-zen', { set: 'p-a' }), pn('b', 'es-zen', { set: 'p-b' }), pn('c', 'Liste', { linkTo: 'set:p-b' })], portalSets: [{ id: 'p-b', name: 'es-zen', sources: ['q2'], seen: ['https://zwei.example/', 'https://weg.example/'], tidy: true }, { id: 'p-a', name: 'ES-zen', sources: ['q1'], seen: ['https://eins.example/'], off: ['https://weg.example/'], tidy: true }, { id: 'x', name: 'Jobsuche', sources: [], linkTo: 'set:p-b' }] });

describe('A524 gleiche Collections', () => {
  it('werden eine, mit allen Seiten; Entferntes bleibt weg', () => {
    const w = joinTwins(zwei()); expect(w.portalSets!.map((s) => s.id)).toEqual(['p-a', 'x']);
    expect(setOf(w, 'p-a')).toMatchObject({ name: 'ES-zen', sources: ['q1', 'q2'], seen: ['https://eins.example/', 'https://zwei.example/'], off: ['https://weg.example/'], tidy: true });
  });
  it('alle Verweise ziehen mit: Portale, Verknüpfungen, Cases, Slots, Layouts, andere Geräte', () => {
    const w0: Workspace = { ...zwei(), scenarios: [{ id: 'k', name: 'Case', space: '', sets: ['p-b', 'p-a'] }], setSlots: { '': { 'p-b': 's2', x: 's3' } }, deskLayouts: { '': { list: [{ id: 'l', name: 'Büro', saved: { panels: [pn('l1', 'es-zen', { set: 'p-b' })] } }] } } as unknown as Workspace['deskLayouts'], deskSets: { ipad: pack(pn('i', 'es-zen', { set: 'p-b' })) }, closed: [{ id: 'z', kind: 'portal', win: '', at: 1, panel: pn('zu', 'es-zen', { set: 'p-b' }) }] };
    const w = joinTwins(w0); expect(JSON.stringify(w)).not.toContain('p-b'); expect(w.panels.map((p) => p.name)).toEqual(['ES-zen', 'ES-zen', 'Liste']);
    expect(w.scenarios[0]!.sets).toEqual(['p-a']); expect(w.setSlots).toEqual({ '': { 'p-a': 's2', x: 's3' } }); expect(w.deskSets!.ipad!.f.panels[0]).toMatchObject({ name: 'ES-zen', set: 'p-a' });
  });
  it('zeigt die Verknüpfung danach auf sich selbst, fällt sie weg', () => { const w = zwei(); w.portalSets![1]!.linkTo = 'set:p-b'; expect(setOf(joinTwins(w), 'p-a')!.linkTo).toBeUndefined(); });
  it('ohne Doppelte bleibt der Stand derselbe', () => { const w = joinTwins(zwei()); expect(joinTwins(w)).toBe(w); });
  it('Reihenfolge egal: beide Geräte kommen zum selben Ergebnis', () => { const a = zwei(); const b = { ...a, portalSets: [...a.portalSets!].reverse() }; expect(joinTwins(a).portalSets!.map((s) => s.id).sort()).toEqual(joinTwins(b).portalSets!.map((s) => s.id).sort()); });
  it('räumt nach der nächsten Bedienung auf und vermerkt die Löschung', () => { const w = reducer(zwei(), { type: 'rename', id: 'c', name: 'Liste 1' } as Action); expect(w.portalSets!.some((s) => s.id === 'p-b')).toBe(false); expect(w.sync?.gone?.portalSets?.['p-b']).toBeGreaterThan(0); expect(reread(w).panels.filter((p) => p.set === 'p-a')).toHaveLength(2); });
});

describe('A524 umbenennen', () => {
  const start = (): Workspace => ({ ...base(), panels: [pn('a', 'Jobsuche', { set: 's' }), pn('b', 'Jobsuche 2', { set: 's' })], portalSets: [{ id: 's', name: 'Jobsuche', sources: [], tidy: true }], deskSets: { win: pack(pn('w', 'Jobsuche', { set: 's' }), pn('w2', 'Mein Portal', { set: 's' })) }, deskLayouts: { '': { list: [{ id: 'l', name: 'Büro', saved: { panels: [pn('l1', 'Jobsuche', { set: 's' })] } }] } } as unknown as Workspace['deskLayouts'] });
  it('gilt auch für das zweite Portal, Layouts und die Desks der anderen Geräte', () => {
    const w = reducer(start(), rename('s', 'Bewerbung')); expect(w.panels.map((p) => p.name)).toEqual(['Bewerbung', 'Bewerbung 2']); expect(w.deskSets!.win!.f.panels.map((p) => p.name)).toEqual(['Bewerbung', 'Mein Portal']);
    expect(w.deskLayouts!['']!.list![0]!.saved!.panels[0]!.name).toBe('Bewerbung');
  });
  it('ohne neuen Namen bleibt der Stand derselbe', () => { const w = start(); expect(spreadNames(w, w)).toBe(w); const n = { ...w, portalSets: [...w.portalSets!] }; expect(spreadNames(w, n)).toBe(n); });
  it('Abgleich: Das andere Gerät hat umbenannt, hier wurde inzwischen gearbeitet', () => {
    const hier: Workspace = { ...start(), deskOwner: 'g-hier', deskSets: undefined }; const dort: Workspace = { ...hier, portalSets: [{ ...hier.portalSets![0]!, name: 'Bewerbung' }], sync: { t: { portalSets: { s: { _: 200, name: 200 } } } } };
    const r = mergeSynced(hier, dort, { hereNewer: true, syncedAt: 100 }).ws; expect(setOf(r, 's')!.name).toBe('Bewerbung'); expect(r.panels.map((p) => p.name)).toEqual(['Bewerbung', 'Bewerbung 2']);
  });
  it('Abgleich: dort zusammengelegt, die Portale hier behalten ihre Collection', () => { const w = zwei(); const m = { ...w, portalSets: joinTwins(w).portalSets }; const r = carrySets(w, m); expect(panelsOfSet(r, 'p-a')).toHaveLength(2); expect(r.panels[2]!.linkTo).toBe('set:p-a'); });
  it('dort gelöscht: hier wird nichts umgehängt', () => { const w = zwei(); const m = { ...w, portalSets: w.portalSets!.filter((s) => s.id === 'x') }; expect(carrySets(w, m)).toBe(m); });
});

describe('A524 ⌘Z nach dem Umziehen', () => {
  const at = (w: Workspace) => areaOf(viewOf(w, setup), panelsOfSet(w, 's')[0]!.id);
  const start = () => { let w = noteSetup(bm(base(), 2), setup); w = reducer(w, { type: 'portalSet', edit: { k: 'new', id: 's', name: 'Jobsuche' } }); w = reducer(w, { type: 'portalSet', edit: { k: 'sources', id: 's', ids: ['b0', 'b1'] } }); const [a, b] = viewOf(w, setup).slots.map((s) => s.id) as [string, string]; return { a, b, put: (_x: Workspace, area: string): Action => ({ type: 'portalSetAt', setup, id: 's', spot: { win: '', area } }), w }; };
  it('merkt sich den Umzug, das erste Öffnen nicht', () => { const { w, a, b, put } = start(); expect(movedBy(w, put(w, a))).toBeUndefined(); const n = reducer(w, put(w, a)); expect(movedBy(n, put(n, b))).toBeDefined(); expect(movedBy(n, { type: 'distribute', setup } as Action)).toBeUndefined(); });
  it('geht zurück in den alten Slot, danach ist nichts mehr zu tun', () => {
    const { w, a, b, put } = start(); const n = reducer(w, put(w, a)); const drop = movedBy(n, put(n, b))!; const list = LU.pushSnap([], { ...LU.layoutSnap(n), drop }); const m = reducer(n, put(n, b)); expect(at(m)).toBe(b);
    const r = LU.popSnap(m, list)!; expect(r.snap.drop).toBe(drop); const z = reducer(m, { type: 'deskDropUndo', undo: drop }); expect(at(z)).toBe(a); expect(LU.popSnap(z, list)).toBeNull(); expect(LU.popSnap(undoDeskDrop(m, drop), list)).toBeNull();
  });
  it('auch nach dem Ablegen auf einem anderen Desk', () => {
    const two = { ...setup, win: 'w2' }; let w = noteSetup(base(), setup); w = noteSetup({ ...w, windows: [{ id: 'w2', name: 'Desk 2' }], panels: [...w.panels, pn('x', 'Portal 9', { win: 'w2' })] }, two); const id = w.panels[0]!.id; const area = viewOf(w, two).slots[0]!.id;
    const a: Action = { type: 'deskDrop', what: { id, ids: [id], whole: false, name: '', from: setup }, to: two, target: area, zone: 'center', blank: 'leer' }; const drop = movedBy(w, a)!; const m = reducer(w, a); expect(m.panels.find((p) => p.id === id)!.win).toBe('w2');
    expect(LU.popSnap(m, [{ ...LU.layoutSnap(w), drop }])).not.toBeNull(); const z = reducer(m, { type: 'deskDropUndo', undo: drop }); expect(z.panels.find((p) => p.id === id)!.win ?? '').toBe(''); expect(LU.popSnap(z, [{ ...LU.layoutSnap(w), drop }])).toBeNull();
  });
});

describe('A524 Gast', () => {
  it('jeder Schlüssel bekommt einen eigenen Namen', () => { const u = guestTokenUrl('E-Sources', new Date(2026, 11, 25, 9, 5)); expect(u).toContain('scopes=gist'); expect(decodeURIComponent(u)).toContain('description=E-Sources Gast 2026-12-25 09.05'); });
});
