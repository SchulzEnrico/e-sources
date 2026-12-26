/** A532 (F-292, F-291): Stacks höchstens 5, Tabs höchstens 7, Dock statt Wandern, Reihenfolge der Library */
import { describe, expect, it } from 'vitest';
import { groups, openBookmark } from './bookmarks';
import { closedOf, restoreClosed } from './closed';
import { cloneContent } from './deskLayouts';
import { focusOf, radarOf } from './focus';
import { trimLimits } from './limits';
import { noteSetup } from './move';
import { layoutKey } from './screen';
import { parseWorkspace } from './storage';
import type { PanelMeta, Workspace } from './types';
import { reducer } from './useWorkspace';
import * as W from './workspace';

const setup = { cls: 'laptop', orientation: 'landscape', lines: 2 } as const;
const portal = (id: string, n = 1): PanelMeta => ({ id, name: id, tabs: Array.from({ length: n }, (_, i) => ({ id: `${id}-t${i}`, url: `https://${id}${i}.example/` })), activeTab: `${id}-t0` });
/** Slots als Listen von Portalen, der Rest im Dock */
const desk = (slots: PanelMeta[][], dock: PanelMeta[] = []): Workspace => {
  let ws: Workspace = { ...W.defaultWorkspace(), panels: slots.map((s) => s[0]!) };
  ws = noteSetup(ws, setup);
  const v = W.viewOf(ws, setup); const of = (id: string) => W.areaOf(v, id)!;
  const areas = Object.fromEntries(slots.map((s) => [of(s[0]!.id), { id: of(s[0]!.id), panels: s.map((p) => p.id), front: s[0]!.id }]));
  ws = { ...ws, panels: [...slots.flat(), ...dock] };
  return W.setArrangement(ws, setup, { tree: v.tree!, areas, ...(dock.length ? { dock: dock.map((p) => p.id) } : {}) });
};
const slots = (ws: Workspace) => W.viewOf(ws, setup).slots.map((s) => s.panels.map((p) => p.id));
const dock = (ws: Workspace) => W.viewOf(ws, setup).dock.map((p) => p.id);
const again = (ws: Workspace) => parseWorkspace(JSON.parse(JSON.stringify(ws)))!;

describe('A532 der achte Tab', () => {
  it('öffnet ein neues Portal im selben Stack, der neunte kommt dazu', () => {
    let ws = desk([[portal('a', 7)], [portal('b')]]);
    ws = reducer(ws, { type: 'addTab', id: 'a', url: 'https://neu.example/' });
    expect(slots(ws)).toEqual([['a', 'a~2'], ['b']]); expect(W.viewOf(ws, setup).slots[0]!.front.id).toBe('a~2'); expect(ws.panels.find((p) => p.id === 'a~2')!.name).toBe('a 2');
    const r = openBookmark(ws, 'a', 'https://neunte.example/'); expect(r).toMatchObject({ result: 'more', panel: 'a~2' }); expect(r.ws.panels).toHaveLength(3);
    expect(openBookmark(r.ws, 'a', 'https://neu.example/')).toMatchObject({ result: 'switched', panel: 'a~2' });
  });
  it('voller Stack: ins Dock', () => {
    const ws = reducer(desk([['a', 'c', 'd', 'e', 'f'].map((x) => portal(x, x === 'a' ? 7 : 1)), [portal('b')]]), { type: 'addTab', id: 'a', url: 'https://neu.example/' });
    expect(slots(ws)[0]).toHaveLength(5); expect(dock(ws)).toEqual(['a~2']);
  });
  it('geschlossener Tab eines inzwischen vollen Portals kommt im Folge-Portal zurück', () => {
    let ws = desk([[portal('a', 7)]]); ws = reducer(ws, { type: 'closeTab', id: 'a', tab: 'a-t3' }); ws = reducer(ws, { type: 'addTab', id: 'a', url: 'https://x.example/' });
    const r = restoreClosed(ws, setup); expect(r).toMatchObject({ result: 'ok', panel: 'a~2' }); expect(r.ws.panels.find((p) => p.id === 'a~2')!.tabs[0]!.url).toBe('https://a3.example/');
  });
});

describe('A532 Dock', () => {
  const voll = () => desk([[portal('a')], [portal('b')], [portal('c')], [portal('d')]]);
  it('fünftes Portal am vollen Desk liegt im Dock, bleibt nach dem Speichern dort und zählt nicht zum Fokus', () => {
    const w0 = voll(); const ws = again(reducer(w0, { type: 'add', setup, id: 'e' })); expect(dock(ws)).toEqual(['e']); expect(slots(ws)).toEqual(slots(w0)); expect(focusOf(ws, setup).points).toBe(4);
  });
  it('nach vorn holen tauscht mit dem gewählten Slot; frei gewordener Platz wird nicht von selbst gefüllt', () => {
    const ws = desk([[portal('a')], [portal('b')], [portal('c')], [portal('d')]], [portal('e')]);
    const x = reducer(ws, { type: 'stackFront', setup, id: 'e', near: W.areaOf(W.viewOf(ws, setup), 'b')! }); expect(slots(x).flat().sort()).toEqual(['a', 'c', 'd', 'e']); expect(dock(x)).toEqual(['b']);
    const y = W.removePanel(ws, 'a'); expect(slots(y)).toHaveLength(3); expect(dock(y)).toEqual(['e']); expect(slots(reducer(y, { type: 'stackFront', setup, id: 'e' }))).toHaveLength(4);
  });
  it('„Ins Dock“ und Slot schließen; das letzte Portal bleibt auf dem Desk', () => {
    const ws = reducer(voll(), { type: 'portalDock', setup, id: 'a' }); expect(dock(ws)).toEqual(['a']); expect(W.toDock(desk([[portal('a')]]), setup, ['a'])).toBeNull();
    expect(dock(W.closeSlot(voll(), setup, W.areaOf(W.viewOf(voll(), setup), 'c')!)!.ws)).toEqual(['c']);
  });
  it('steht im Cockpit und wandert mit kopierten Layouts', () => {
    const ws = desk([[portal('a')]], [portal('e')]); const w = radarOf(ws, W.viewOf(ws, setup).slots, setup)[0]!; expect(w.areas.at(-1)).toMatchObject({ dock: true, rect: null }); expect(w.areas.at(-1)!.panels.map((p) => p.meta.id)).toEqual(['e']);
    const c = cloneContent({ panels: ws.panels, layouts: ws.layouts, preferred: {}, areaNames: [] }); expect(c.panels.map((p) => p.id)).toContain(c.layouts[layoutKey(setup)]!.dock![0]);
  });
});

describe('A532 Fokus', () => {
  it('Beispiele aus Doc A531: vorn 1, weiterer Tab 0,5, verdeckt 0,5 ohne Tabs', () => {
    const vier = (n: number) => focusOf(desk(['a', 'b', 'c', 'd'].map((x) => [portal(x, n)])), setup);
    expect([1, 2, 3, 4, 5, 7].map((n) => [vier(n).points, vier(n).color])).toEqual([[4, 'grün'], [6, 'grün'], [8, 'gelb'], [10, 'orange'], [12, 'rot'], [16, 'rot']]);
    expect(focusOf(desk([[portal('a', 7), ...['b', 'c', 'd', 'e'].map((x) => portal(x, 7))]]), setup)).toMatchObject({ points: 6, covered: 4 });
  });
});

describe('A532 ältere Stände', () => {
  it('Tabs über sieben schließen, der gezeigte bleibt, „Zuletzt geschlossen“ holt sie zurück', () => {
    const ws = desk([[{ ...portal('a', 9), activeTab: 'a-t8' }]]); const t = trimLimits(ws); expect(t).toMatchObject({ tabs: 2, portals: 0 });
    const a = t.ws.panels[0]!; expect(a.tabs).toHaveLength(7); expect(a.activeTab).toBe('a-t8'); expect(a.tabs.at(-1)!.id).toBe('a-t8');
    const r = restoreClosed(t.ws, setup, closedOf(t.ws)[0]!.id); expect(r.ws.panels.find((p) => p.id === r.panel)!.tabs.map((x) => x.id)).toEqual(['a-t6', 'a-t7']);
    expect(trimLimits(t.ws).ws).toBe(t.ws); expect(again(ws).panels[0]!.tabs).toHaveLength(7);
  });
  it('Portale über fünf im gezeigten Stack schließen, in anderen Anordnungen liegen sie im Dock', () => {
    const ws = desk([['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((x) => portal(x))]); const t = trimLimits(ws); expect(t.portals).toBe(2); expect(slots(t.ws)[0]).toHaveLength(5); expect(closedOf(t.ws)).toHaveLength(2);
    const other = { ...ws, winSetup: { '': 'monitor:landscape:2' } }; expect(trimLimits(other).portals).toBe(0); expect(slots(other)[0]).toHaveLength(5); expect(dock(other)).toEqual(['f', 'g']);
  });
  it('am Telefon wird nichts geschlossen, dort hatte E-Sources selbst gestapelt', () => {
    const phone = { cls: 'phone', orientation: 'portrait', lines: 1 } as const; const list = 'abcdefgh'.split('').map((x) => portal(x)); let ws: Workspace = noteSetup({ ...W.defaultWorkspace(), panels: list }, phone);
    ws = W.setArrangement(ws, phone, { tree: { id: 's' }, areas: { s: { id: 's', panels: list.map((p) => p.id), front: 'h' } } }); expect(trimLimits(ws).ws).toBe(ws); const v = W.viewOf(ws, phone); expect(v.slots[0]!.front.id).toBe('h'); expect(v.dock).toHaveLength(3);
  });
});

describe('A532 Library', () => {
  it('Tags ändern die Reihenfolge nie (Enrico 26.12. 09:45)', () => {
    const mk = (tags: string[][]) => ({ ...W.defaultWorkspace(), categories: [{ id: 'z', name: 'Zuerst' }, { id: 'a', name: 'Dann' }], bookmarks: tags.map((t, i) => ({ id: `b${i}`, title: `T${9 - i}`, url: `https://s${i}.example/`, category: i % 2 ? 'a' : 'z', tags: t, panels: [] })) }) as unknown as Workspace;
    const order = (ws: Workspace) => groups(ws, null).map((g) => [g.category?.id, g.items.map((b) => b.id)]);
    expect(order(mk([['x'], ['b'], ['a'], ['c'], []]))).toEqual([['z', ['b0', 'b2', 'b4']], ['a', ['b1', 'b3']]]); expect(order(mk([['x'], ['b'], ['a'], ['c'], []]))).toEqual(order(mk([[], [], [], [], []])));
  });
});
