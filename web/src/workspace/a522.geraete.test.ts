/** A522 (F-278, Doc „A522 Eigener Desk je Gerät“, Weg B): jedes Gerät hat eigene Desks, die Inhalte sind gemeinsam */
import { describe, expect, it } from 'vitest';
import { layoutsOf } from './deskLayouts';
import * as DD from './deviceDesks';
import * as DM from './deviceMerge';
import { claimState, stampChanges } from './merge';
import { keepNewTabFields, parseWorkspace, stampWs } from './storage';
import { mergeStale } from './staleMerge';
import { PART_OF } from './transferParts';
import type { PanelMeta, Workspace } from './types';
import { reducer } from './useWorkspace';
import { defaultWorkspace } from './workspace';

const P = (id: string, win = ''): PanelMeta => ({ id, name: id, tabs: [{ id: 't' + id, url: `https://${id}.de/` }], activeTab: 't' + id, ...(win ? { win } : {}) });
const lies = (ws: Workspace) => parseWorkspace(JSON.parse(JSON.stringify(ws)))!;
const tut = (ws: Workspace, next: Partial<Workspace>, at: number) => stampChanges(ws, { ...ws, ...next }, at);
const auf = (ws: Workspace, id?: string) => (id ? DD.setFor(ws, id)?.f.panels ?? [] : ws.panels).map((p) => p.id).sort();
const neu = (id: string, name: string, panels: PanelMeta[], at: number) => tut(DD.nameDevice({ ...defaultWorkspace(), deskOwner: id }, id, name, at), { panels }, at);
const o = (syncedAt: number, first = false, hereNewer = true) => ({ hereNewer, syncedAt, now: 1e6, first });
/** Gerät `h` gleicht mit dem Stand `d` ab, wie `useGistSync` */
const ab = (h: Workspace, d: Workspace, syncedAt = 0, first = false) => { const r = DM.receive(lies(d), h, h.deskOwner!); return { ws: lies(DM.mergeSynced(h, r.ws, o(syncedAt, first)).ws), known: r.known }; };
const mac = () => neu('mac', 'MacBook', [P('m1'), P('m2')], 100);
const win = () => neu('win', 'BUERO-PC', [P('w1')], 200);
const note = (id: string) => ({ id, title: id, text: '', state: 'open', created: 1, changed: 1 }) as never;

describe('A522 getrennte Desks', () => {
  it('jedes Feld eines Desks ist zugeordnet: eigen oder bewusst gemeinsam', () => {
    expect([...DD.SHARED_DESK_PARTS].sort()).toEqual(['caseTemplates', 'embed', 'portalSets', 'ruler', 'scenarios', 'spheres']);
    for (const k of ['pads', 'deskNotes', 'winSetup', 'padDesks', 'groupOn', 'closed'] as const) { expect(PART_OF[k]).toBeDefined(); expect(DD.DESK_FIELDS).toContain(k); }
  });
  it('der Vorfall: ein neues Gerät ändert am Desk des anderen nichts, und umgekehrt', () => {
    const w = ab(win(), mac(), 0, true); expect(w.known).toBe(false); expect(auf(w.ws)).toEqual(['w1']); expect(auf(w.ws, 'mac')).toEqual(['m1', 'm2']);
    const m = ab(mac(), w.ws, 150); expect(m.known).toBe(true); expect(auf(m.ws)).toEqual(['m1', 'm2']); expect(auf(m.ws, 'win')).toEqual(['w1']);
    const w2 = tut(w.ws, { panels: [P('w9')] }, 900); const m2 = ab(m.ws, w2, 300).ws; expect(auf(m2)).toEqual(['m1', 'm2']); expect(auf(m2, 'win')).toEqual(['w9']);
  });
  it('Inhalte sind gemeinsam', () => {
    const w = tut(ab(win(), mac(), 0, true).ws, { notes: [note('n')], portalSets: [{ id: 's', name: 'Jobs', sources: [] }] }, 500);
    const m = ab(mac(), w, 150).ws; expect(m.notes?.map((n) => n.id)).toEqual(['n']); expect(m.portalSets?.[0].name).toBe('Jobs');
  });
  it('fremden Desk zeigen und ändern: gilt dort, der eigene bleibt', () => {
    const w = ab(win(), mac(), 0, true).ws; const f = reducer(w, { type: 'deskFrom', id: 'mac' }); expect(auf(f)).toEqual(['m1', 'm2']); expect(auf(f, 'win')).toEqual(['w1']);
    const g = tut(f, { panels: [...f.panels, P('dazu')] }, 700); const m = ab(ab(mac(), w, 150).ws, g, 300).ws;
    expect(auf(m)).toEqual(['dazu', 'm1', 'm2']); expect(auf(m, 'win')).toEqual(['w1']); expect(auf(reducer(g, { type: 'deskFrom', id: 'win' }))).toEqual(['w1']);
  });
  it('Umschalten zählt nicht als Änderung: hin und zurück ist alles gleich', () => {
    const w = ab(win(), mac(), 0, true).ws; const z = reducer(reducer(w, { type: 'deskFrom', id: 'mac' }), { type: 'deskFrom', id: 'win' });
    expect(z.sync).toEqual(w.sync); expect(auf(z)).toEqual(auf(w)); expect(auf(z, 'mac')).toEqual(auf(w, 'mac'));
  });
  it('beide ändern den Desk vom Mac zugleich: nichts geht verloren', () => {
    const w = ab(win(), mac(), 0, true).ws; const m0 = ab(mac(), w, 150).ws;
    const f = reducer(w, { type: 'deskFrom', id: 'mac' }); const dort = tut(f, { windows: [{ id: 'd2', name: 'Desk 2' }], panels: [...f.panels, P('x', 'd2')] }, 700);
    const hier = tut(m0, { panels: [...m0.panels, P('y')] }, 710); expect(auf(ab(hier, dort, 300).ws)).toEqual(['m1', 'm2', 'x', 'y']);
    // dasselbe, wenn Windows inzwischen wieder seinen eigenen Desk zeigt
    expect(auf(ab(hier, reducer(dort, { type: 'deskFrom', id: 'win' }), 300).ws)).toEqual(['m1', 'm2', 'x', 'y']);
    expect(auf(ab(reducer(dort, { type: 'deskFrom', id: 'win' }), hier, 300).ws, 'mac')).toEqual(['m1', 'm2', 'x', 'y']);
  });
});
describe('A522 Umstellung, neues Gerät, Kopie', () => {
  it('G7: jedes Gerät behält, was es zeigt; ein Stand ohne Gerät gilt für das eigene', () => {
    const alt = tut(defaultWorkspace(), { panels: [P('m1'), P('m2')] }, 100); const m = DD.startHere(alt, 'mac', 'MacBook', 200, true); expect(auf(m)).toEqual(['m1', 'm2']); expect(m.deskOwner).toBe('mac');
    const r = ab(m, alt, 100); expect(r.known).toBe(false); expect(auf(r.ws)).toEqual(['m1', 'm2']);
    const w = ab(DD.startHere(alt, 'win', 'PC', 300, true), r.ws, 100).ws; expect(auf(w)).toEqual(['m1', 'm2']); expect(auf(w, 'mac')).toEqual(['m1', 'm2']);
  });
  it('G5: startet mit dem eigenen Desk, ein weiteres Fenster schaltet nichts um', () => {
    const f = reducer(ab(win(), mac(), 0, true).ws, { type: 'deskFrom', id: 'mac' });
    expect(DD.startHere(f, 'win', 'PC', 900, true).deskOwner).toBe('win'); expect(DD.startHere(f, 'win', 'PC', 900, false).deskOwner).toBe('mac');
  });
  it('G6: neues Gerät leer, die Kopie liegt sofort auf dem Desk und hängt nicht am Original', () => {
    const w = ab(DM.blankHere(win()), mac(), 0, true).ws; expect(DD.isBlank(DD.takeSet(w))).toBe(true);
    const k = reducer(w, { type: 'deskCopy', from: 'mac', own: 'win', name: 'Main Desk von MacBook' });
    expect(k.panels.map((p) => p.name).sort()).toEqual(['m1', 'm2']); expect(k.panels.some((p) => ['m1', 'm2'].includes(p.id))).toBe(false); expect(k.deskOwner).toBe('win'); expect(auf(k, 'mac')).toEqual(['m1', 'm2']);
  });
  it('auf einem vollen Desk kommt die Kopie als Layout, auch während der fremde gezeigt wird', () => {
    const f = reducer(ab(win(), mac(), 0, true).ws, { type: 'deskFrom', id: 'mac' }); const k = lies(reducer(f, { type: 'deskCopy', from: 'mac', own: 'win', name: 'Main Desk von MacBook' }));
    expect(auf(k)).toEqual(['w1']); const l = layoutsOf(k).list.find((x) => x.saved)!; expect(l.name).toBe('Main Desk von MacBook'); expect(l.saved!.panels.map((p) => p.name).sort()).toEqual(['m1', 'm2']);
  });
});
describe('A522 zurückholen, Dateien, Namen', () => {
  it('frühere Fassung holt nur die eigenen Desks, die anderen bleiben', () => {
    const w0 = ab(win(), mac(), 0, true).ws; const jetzt = tut({ ...w0, deskSets: { mac: DD.takeSet(neu('mac', 'MacBook', [P('m3')], 800)) } }, { panels: [P('w2')] }, 800);
    const z = claimState(jetzt, DM.fromVersion(w0, jetzt), 900); expect(auf(z)).toEqual(['w1']); expect(auf(z, 'mac')).toEqual(['m3']);
  });
  it('Datei eines anderen Geräts: sein Desk kommt als eigener an, das Gerät bleibt in der Liste', () => {
    const f = DM.fromFile(mac(), 'win'); expect(f.deskOwner).toBe('win'); expect(auf(f)).toEqual(['m1', 'm2']); expect(auf(f, 'mac')).toEqual(['m1', 'm2']);
    expect(auf(DM.fromFile(ab(win(), mac(), 0, true).ws, 'mac'))).toEqual(['m1', 'm2']);
  });
  it('gleiche Namen bekommen eine Nummer, umbenennen gilt überall', () => {
    const a = DD.nameDevice(DD.nameDevice(defaultWorkspace(), 'a', 'Mac', 1), 'b', 'mac', 2); expect(DD.deviceList(a).map((d) => d.name)).toEqual(['Mac', 'mac 2']);
    const m = ab(mac(), DD.nameDevice(ab(win(), mac(), 0, true).ws, 'win', 'Büro', 900), 150).ws; expect(DD.deviceName(m, 'win')).toBe('Büro');
  });
  it('ein vorgeschlagener Name wird nachgezogen, ein eigener nicht', () => {
    const a = DD.startHere(defaultWorkspace(), 'a', 'Mac', 1, true); expect(DD.deviceName(DD.startHere(a, 'a', 'MacBook Pro', 2, true), 'a')).toBe('MacBook Pro');
    expect(DD.deviceName(DD.startHere(DD.nameDevice(a, 'a', 'Meiner', 2), 'a', 'MacBook Pro', 3, true), 'a')).toBe('Meiner');
  });
  it('gelöschtes Gerät bleibt weg, bis es selbst wieder etwas ändert; das eigene lässt sich nicht löschen', () => {
    const w = ab(win(), mac(), 0, true).ws; const m = ab(mac(), w, 150).ws; const d = reducer(m, { type: 'deviceDrop', id: 'win', own: 'mac', now: 500 }); expect(auf(d, 'win')).toEqual([]);
    expect(ab(d, w, 400).ws.deskSets).toBeUndefined(); expect(auf(ab(d, tut(w, { panels: [P('w5')] }, 800), 400).ws, 'win')).toEqual(['w5']);
    expect(DD.dropDevice(m, 'mac', 'mac', 500)).toBe(m);
  });
});
describe('A522 Speicher', () => {
  it('übersteht Speichern und Laden; Zuordnung der Lesezeichen zu Portalen anderer Geräte bleibt', () => {
    const w = lies({ ...ab(win(), mac(), 0, true).ws, bookmarks: [{ id: 'b', title: 'B', url: 'https://b.de/', category: '', tags: [], panels: ['m1', 'w1', 'weg'] }] });
    expect(w.bookmarks[0].panels).toEqual(['m1', 'w1']); expect(lies(w)).toEqual(w);
  });
  it('ein Fenster mit älterer Fassung löscht die Desks der anderen Geräte nicht', () => {
    const w = ab(win(), mac(), 0, true).ws; const { deskOwner: _o, deskSets: _s, devices: _d, ...alt } = w; const n = keepNewTabFields(w, alt, 2);
    expect([n.deskOwner, auf(n, 'mac')]).toEqual(['win', ['m1', 'm2']]); expect(stampWs(w)).toContain('"_w":3');
  });
  it('zwei Fenster: eins schaltet um, das andere ändert den eigenen Desk', () => {
    const base = ab(win(), mac(), 0, true).ws; const fremd = reducer(base, { type: 'deskFrom', id: 'mac' }); const hier = tut(base, { panels: [P('w7')] }, 700);
    const r = mergeStale(DD.face(base, 'mac'), DD.face(hier, 'mac'), fremd); expect(r.deskOwner).toBe('mac'); expect(auf(r)).toEqual(['m1', 'm2']); expect(auf(r, 'win')).toEqual(['w7']);
  });
});
