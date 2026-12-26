/** A503 (F-290): benannte Portale mit ihren Seiten – mitführen, aufrufen, bearbeiten, abgleichen, speichern */
import { describe, expect, it } from 'vitest';
import { FOLD, isLong } from '../components/Fold';
import cockpit from '../components/SourceCockpit.tsx?raw';
import named from '../components/NamedPortals.tsx?raw';
import library from '../components/Bookmarks.tsx?raw';
import * as PS from './portalSets';
import { portalStore } from './a503.help';
import type { Workspace } from './types';
import { reducer } from './useWorkspace';
import { TAB_MAX, viewOf } from './workspace';

const { setup, base, bm, reread } = portalStore;
const P = (ws: Workspace, i = 0) => ws.panels[i]!;
const name = (ws: Workspace, n: string, i = 0) => reducer(ws, { type: 'rename', id: P(ws, i).id, name: n });
const go = (ws: Workspace, url: string, i = 0) => reducer(ws, { type: 'setUrl', id: P(ws, i).id, url });
const sets = (ws: Workspace) => ws.portalSets ?? [];

describe('A503 mitführen', () => {
  it('erst ein eigener Name bringt das Portal in die Liste, „Portal 1“ nicht', () => {
    const a = go(base(), 'https://a.de'); expect(sets(a)).toEqual([]);
    const b = name(a, 'Jobsuche'); expect(sets(b)).toEqual([{ id: `p-${P(a).id}`, name: 'Jobsuche', sources: [], seen: ['https://a.de'] }].map((x) => expect.objectContaining({ ...x, seen: [expect.stringContaining('a.de')] })));
  });
  it('umbenennen gilt in beide Richtungen', () => {
    let w = name(base(), 'Jobsuche'); w = name(w, 'Stellen'); expect(sets(w).map((s) => s.name)).toEqual(['Stellen']);
    w = reducer(w, { type: 'portalSet', edit: { k: 'name', id: sets(w)[0]!.id, name: 'Arbeit' } }); expect(P(w).name).toBe('Arbeit');
  });
  it('gleicher Name = dieselbe Liste', () => { let w = name(base(), 'Jobsuche'); w = name(w, 'jobsuche', 1); expect(sets(w)).toHaveLength(1); expect(P(w, 1).set).toBe(P(w).set); });
  it('merkt sich Seiten; weiter im selben Tab ersetzt die vorige, ein neuer Tab kommt dazu', () => {
    let w = go(name(base(), 'Jobsuche'), 'https://a.de/1'); w = go(w, 'https://a.de/2'); expect(sets(w)[0]!.seen).toEqual(['https://a.de/2']);
    w = reducer(w, { type: 'openBookmark', panel: P(w).id, url: 'https://b.de/' }); expect(sets(w)[0]!.seen).toHaveLength(2);
  });
  it('bleibt nach dem Schließen, gelöscht kommt es nicht von selbst wieder', () => {
    let w = go(name(base(), 'Jobsuche'), 'https://a.de/'); const id = sets(w)[0]!.id;
    const zu = reducer(w, { type: 'remove', id: P(w).id }); expect(sets(zu)[0]!.name).toBe('Jobsuche'); expect(PS.desksOfSet(zu, id)).toEqual([]);
    const set = sets(w)[0]!; w = reducer(w, { type: 'portalSet', edit: { k: 'delete', id } }); expect(w.portalSets).toBeUndefined(); expect(P(w).name).toBe('Jobsuche');
    w = go(w, 'https://c.de/'); expect(w.portalSets).toBeUndefined();
    const back = reducer(w, { type: 'portalSet', edit: { k: 'back', set, at: 0 } }); expect(P(back).set).toBe(id); expect(sets(back)).toHaveLength(1);
  });
});
describe('A503 aufrufen', () => {
  const mit = (n: number) => { let w = reducer(bm(base(), n), { type: 'portalSet', edit: { k: 'new', id: 's1', name: 'Jobsuche' } }); return (w = reducer(w, { type: 'portalSet', edit: { k: 'sources', id: 's1', ids: w.bookmarks.map((b) => b.id) } })); };
  const urls = (w: Workspace) => PS.panelsOfSet(w, 's1').map((p) => p.tabs.map((t) => t.url));
  it('neu: ein Portal mit allen Seiten, die erste vorn', () => {
    const w0 = mit(3); const w = reducer(w0, { type: 'portalSetOpen', setup, id: 's1', max: 9 }); const p = PS.panelsOfSet(w, 's1');
    expect(p).toHaveLength(1); expect(p[0]!.name).toBe('Jobsuche'); expect(p[0]!.tabs).toHaveLength(3); expect(p[0]!.activeTab).toBe(p[0]!.tabs[0]!.id);
    expect(viewOf(w, setup).slots.length).toBe(viewOf(w0, setup).slots.length + 1);
    expect(sets(w)[0]!.seen).toBeUndefined(); // zugeordnete Seiten stehen nicht noch einmal als gemerkt da
  });
  it('noch einmal: nichts doppelt, nur Fehlendes', () => {
    let w = reducer(mit(3), { type: 'portalSetOpen', setup, id: 's1', max: 9 }); const n = w.panels.length;
    expect(PS.planOpen(w, 's1', '').missing).toEqual([]); w = reducer(w, { type: 'portalSetOpen', setup, id: 's1', max: 9 }); expect(w.panels).toHaveLength(n); expect(urls(w)[0]).toHaveLength(3);
    const p = PS.panelsOfSet(w, 's1')[0]!; w = reducer(w, { type: 'closeTab', id: p.id, tab: p.tabs[1]!.id }); expect(PS.planOpen(w, 's1', '').missing).toHaveLength(1);
    expect(urls(reducer(w, { type: 'portalSetOpen', setup, id: 's1', max: 9 }))[0]).toHaveLength(3);
  });
  it('Desk voll: Tausch mit dem vorderen Portal, das ins Dock geht (F-292), die Nachbarn behalten Namen und Seiten', () => {
    const w0 = mit(2); const v = viewOf(w0, setup); const w = reducer(w0, { type: 'portalSetOpen', setup, id: 's1', max: v.slots.length, near: v.slots[0]!.id });
    expect(viewOf(w, setup).slots).toHaveLength(v.slots.length); expect(viewOf(w, setup).slots[0]!.panels.map((p) => p.set)).toEqual(['s1']); expect(viewOf(w, setup).dock.map((p) => p.id)).toEqual([v.slots[0]!.front.id]); expect(w0.panels.every((p) => w.panels.find((x) => x.id === p.id)!.name === p.name)).toBe(true);
  });
  it('mehr als sieben Seiten: der Rest in ein zweites Portal im selben Stapel, ohne neue Liste', () => {
    const w = reducer(mit(12), { type: 'portalSetOpen', setup, id: 's1', max: 9 }); expect(urls(w).map((l) => l.length)).toEqual([TAB_MAX, 12 - TAB_MAX]); expect(PS.panelsOfSet(w, 's1').map((p) => p.name)).toEqual(['Jobsuche', 'Jobsuche 2']); expect(sets(w)).toHaveLength(1);
  });
  it('entfernte Seite bleibt draußen, neu zugeordnet gilt sie wieder', () => {
    let w = mit(2); const b = w.bookmarks[0]!; w = reducer(w, { type: 'portalSet', edit: { k: 'drop', id: 's1', url: b.url } }); expect(PS.pagesOf(w, sets(w)[0]!)).toHaveLength(1);
    w = reducer(w, { type: 'portalSetOpen', setup, id: 's1', max: 9 }); w = reducer(w, { type: 'openBookmark', panel: PS.panelsOfSet(w, 's1')[0]!.id, url: b.url }); expect(PS.pagesOf(w, sets(w)[0]!)).toHaveLength(1);
    w = reducer(w, { type: 'portalSet', edit: { k: 'sources', id: 's1', ids: w.bookmarks.map((x) => x.id) } }); expect(PS.pagesOf(w, sets(w)[0]!)).toHaveLength(2); expect(sets(w)[0]!.off).toBeUndefined();
  });
});
describe('A503 speichern und abgleichen', () => {
  it('übersteht Speichern und Laden, Unlesbares fällt weg', () => {
    const w = go(name(base(), 'Jobsuche'), 'https://a.de/'); const r = reread(w); expect(r.portalSets).toEqual(w.portalSets); expect(P(r).set).toBe(P(w).set);
    expect(PS.parsePortalSets([{ id: 'a', name: 'A', sources: [1, 'x', 'x'], seen: ['javascript:1', 'https://a.de'] }, { id: 'a', name: 'B' }, { name: 'C' }, null])).toEqual([{ id: 'a', name: 'A', sources: ['x'], seen: ['https://a.de'] }]);
  });
  it('zwei Geräte: neue Portale beider Seiten bleiben, Löschen kommt an', () => {
    const w = name(base(), 'Jobsuche'); const add = (id: string, n: string) => reducer(w, { type: 'portalSet', edit: { k: 'new', id, name: n } });
    const m = portalStore.merge(w, add('x', 'Gesundheit'), add('y', 'Reise')); expect(sets(m).map((s) => s.name).sort()).toEqual(['Gesundheit', 'Jobsuche', 'Reise']);
    const g = portalStore.merge(w, reducer(w, { type: 'portalSet', edit: { k: 'delete', id: sets(w)[0]!.id } }), w); expect(sets(g)).toEqual([]);
  });
});
describe('A503 lange Kategorien (F-35, Enrico 24.12. 18:20)', () => {
  it('erst ab elf wird zugeklappt, für ein oder zwei weitere lohnt kein Knopf', () => { expect([8, 10, 11, 61].map(isLong)).toEqual([false, false, true, true]); expect(FOLD).toBe(8); });
  it('gilt an allen drei Stellen, und beim Suchen steht alles da', () => { for (const s of [cockpit, named, library]) { expect(s).toMatch(/useFold\(!!query\.trim\(\)/); expect(s).toContain('fold.cut(key, g.items)'); expect(s).toContain('<FoldButton '); } });
});
