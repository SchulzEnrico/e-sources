/** A488 (F-278, Doc „Desks beim Abgleich einzeln zusammenführen“, Option B, D1–D7) und „alle Desks laden zusammen neu“. */
import { describe, expect, it } from 'vitest';
import { layoutsOf, switchLayout } from './deskLayouts';
import { mergeWorkspaces, stampChanges } from './merge';
import { mergeStale, unionSync } from './staleMerge';
import { parseWorkspace } from './storage';
import { SYNC_TEXT } from './terms';
import type { PanelMeta, Workspace } from './types';
import { followBuild } from './update';
import { moveToWindow, renameWindow, returnAll } from './windows';
import { defaultWorkspace } from './workspace';

const NOW = 1e6;
const P = (id: string, win = ''): PanelMeta => ({ id, name: id, tabs: [{ id: 't' + id, url: `https://${id}.de/` }], activeTab: 't' + id, ...(win ? { win } : {}) });
const tut = (ws: Workspace, next: Partial<Workspace>, at: number): Workspace => stampChanges(ws, { ...ws, ...next }, at);
const laden = (ws: Workspace): Workspace => parseWorkspace(JSON.parse(JSON.stringify(ws)))!;
const roh = (a: Workspace, b: Workspace) => [
  mergeWorkspaces(a, b, { hereNewer: false, syncedAt: 0, now: NOW, device: 'iPhone', own: 'Mac' }),
  mergeWorkspaces(b, a, { hereNewer: true, syncedAt: 0, now: NOW, device: 'Mac', own: 'iPhone' }),
];
const beide = (a: Workspace, b: Workspace): Workspace[] => roh(a, b).map((r) => laden(r.ws));
const auf = (ws: Workspace, win = '') => ws.panels.filter((p) => (p.win ?? '') === win).map((p) => p.id).sort();
const alle = (ws: Workspace) => [...ws.panels, ...Object.values(ws.deskLayouts ?? {}).flatMap((d) => d.list.flatMap((l) => l.saved?.panels ?? []))].map((p) => p.id);
const einmal = (ws: Workspace) => expect(new Set(alle(ws)).size).toBe(alle(ws).length);
const D2 = 'd2';
const start: Workspace = { ...defaultWorkspace(), panels: [P('a'), P('b'), P('c', D2), P('d', D2)], windows: [{ id: D2, name: 'Desk 2' }] };

describe('A488: je Desk gilt die spätere Änderung', () => {
  it('Beispiel aus dem Doc: neuer Desk hier, danach nur eine Aufgabe dort', () => {
    const mac = tut(start, { panels: [...start.panels, P('x', 'd3')], windows: [...start.windows, { id: 'd3', name: 'Desk 3' }] }, 100);
    for (const ws of beide(mac, tut(start, { notes: [{ id: 'n', title: 'x', text: '', state: 'done', created: 1, changed: 900 } as never] }, 900))) {
      expect(ws.windows.map((w) => w.name)).toEqual(['Desk 2', 'Desk 3']);
      expect(auf(ws, 'd3')).toEqual(['x']);
      expect(ws.notes).toHaveLength(1);
    }
  });
  it('Desk 2 hier, Main Desk dort: beide Änderungen gelten', () => {
    const a = tut(start, { panels: [...start.panels, P('e', D2)] }, 100);
    const b = tut(start, { panels: [...start.panels, P('f')] }, 900);
    for (const ws of beide(a, b)) {
      expect(auf(ws)).toEqual(['a', 'b', 'f']);
      expect(auf(ws, D2)).toEqual(['c', 'd', 'e']);
      expect(ws.deskLayouts).toBeUndefined();
      einmal(ws);
    }
  });
  it('nur einen anderen Tab ansehen oder ein Pad nach vorn holen zählt nicht (D3)', () => {
    const zwei = { ...start, panels: start.panels.map((p) => (p.id === 'a' ? { ...p, tabs: [...p.tabs, { id: 'z', url: 'https://z.de/' }] } : p)) };
    expect(stampChanges(zwei, { ...zwei, panels: zwei.panels.map((p) => (p.id === 'a' ? { ...p, activeTab: 'z' } : p)) }, 5).sync).toBeUndefined();
    const pad = { ...start, pads: [{ id: 'p', desk: '', sheets: ['s'], active: 's' }, { id: 'q', desk: '', sheets: ['r'], active: 'r' }] } as Workspace;
    expect(stampChanges(pad, { ...pad, pads: [...pad.pads!].reverse() }, 5).sync).toBeUndefined();
  });
  it('von selbst vergebene Slot-Namen zählen nicht, eigene schon', () => {
    const slot = (name: string): Partial<Workspace> => ({ areaNames: [{ id: 's', name }], panels: start.panels.map((p) => (p.id === 'a' ? { ...p, areaName: 's' } : p)) });
    expect(tut(start, slot('Slot 1'), 5).sync).toBeUndefined();
    expect(tut(start, slot('Kunden'), 5).sync?.t?.desks).toEqual({ '': { _: 5 } });
  });
  it('Name des Desks zählt; gleiche Namen neuer Desks bekommen eine Nummer', () => {
    for (const ws of beide(tut(start, renameWindow(start, D2, 'Kunden'), 100), tut(start, { pause: 5 }, 900))) expect(ws.windows[0].name).toBe('Kunden');
    const neu = (id: string, p: string, at: number) => tut(start, { panels: [...start.panels, P(p, id)], windows: [...start.windows, { id, name: 'Desk 3' }] }, at);
    for (const ws of beide(neu('d3', 'x', 100), neu('d4', 'y', 200))) expect(ws.windows.map((w) => w.name).sort()).toEqual(['Desk 2', 'Desk 3', 'Desk 4']);
  });
});

describe('A488: beide ändern denselben Desk (D2)', () => {
  const mac = tut(start, { panels: [...start.panels, P('m')] }, 100);
  const phone = tut(start, { panels: [...start.panels, P('i')] }, 900);
  it('die spätere gilt, die frühere liegt vollständig als Layout darin', () => {
    for (const r of roh(mac, phone)) {
      const ws = laden(r.ws);
      expect(auf(ws)).toEqual(['a', 'b', 'i']);
      expect(r.desks).toEqual(['Main Desk']);
      const l = layoutsOf(ws).list.find((x) => x.saved)!;
      expect(l.name).toMatch(/^Main Desk vom Mac, \d\d\.\d\d\. \d\d:\d\d$/);
      expect(l.saved!.panels.map((p) => p.name).sort()).toEqual(['a', 'b', 'm']);
      expect(l.saved!.panels.some((p) => p.id === 'm')).toBe(true);
      einmal(ws);
      expect(auf(switchLayout(ws, '', l.id))).toHaveLength(3);
    }
  });
  it('ein weiterer Abgleich legt kein zweites Layout an', () => {
    const [ws] = beide(mac, phone);
    const { sync: _s, ...nochmal } = laden(mergeWorkspaces(ws, ws, { hereNewer: true, syncedAt: 0, now: NOW }).ws);
    const { sync: _t, ...vorher } = ws;
    expect(nochmal).toEqual(vorher);
    for (const x of beide(tut(mac, { pause: 5 }, 950), ws)) expect(layoutsOf(x).list).toHaveLength(2);
  });
  it('was die geltende Seite geschlossen hat, kommt nicht als Layout zurück; leere Portale auch nicht', () => {
    const zu = tut(start, { panels: start.panels.filter((p) => p.id !== 'b') }, 900);
    const um = tut(start, { panels: start.panels.map((p) => (p.id === 'a' ? { ...p, name: 'A' } : p)) }, 100);
    for (const ws of beide(um, zu)) expect([auf(ws), ws.deskLayouts]).toEqual([['a'], undefined]);
    const leer = tut(start, { panels: [...start.panels, { id: 'l', name: 'Portal 9', tabs: [{ id: 'l1' }], activeTab: 'l1' }] }, 100);
    for (const ws of beide(leer, phone)) expect(ws.deskLayouts).toBeUndefined();
  });
});

describe('A488: Schließen und Verschieben', () => {
  it('geschlossen bleibt geschlossen, außer der Desk wurde danach geändert (D4)', () => {
    const zu = stampChanges(start, returnAll(start, D2), 100);
    for (const ws of beide(zu, tut(start, { pause: 5 }, 900))) {
      expect(ws.windows).toEqual([]);
      expect(auf(ws)).toEqual(['a', 'b', 'c', 'd']);
    }
    const da = tut({ ...start, deskLooks: { [D2]: { ...start.look, accent: '#112233' } as never } }, { panels: [...start.panels, P('e', D2)] }, 200);
    for (const ws of beide(zu, da)) {
      expect(ws.windows.map((w) => w.id)).toEqual([D2]);
      expect(auf(ws, D2)).toContain('e');
      expect(alle(ws).sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
      expect(ws.deskLooks?.[D2]).toBeTruthy();
    }
  });
  it('ein gezogenes Portal ist nie doppelt und nie weg, egal welcher Desk danach geändert wurde', () => {
    const a = stampChanges(start, moveToWindow(start, ['a'], D2), 100);
    for (const n of [P('n'), P('n', D2)]) {
      for (const ws of beide(a, tut(start, { panels: [...start.panels, n] }, 900))) {
        expect(auf(ws, D2)).toContain('a');
        expect(alle(ws).filter((x) => x === 'a')).toHaveLength(1);
        expect(alle(ws)).toContain('n');
      }
    }
  });
  it('auf jedem Gerät anderswohin verschoben: der später gewählte Platz gilt', () => {
    const drei: Workspace = { ...start, panels: [...start.panels, P('x', 'd3')], windows: [...start.windows, { id: 'd3', name: 'Desk 3' }] };
    for (const ws of beide(stampChanges(drei, moveToWindow(drei, ['a'], D2), 100), stampChanges(drei, moveToWindow(drei, ['a'], 'd3'), 200))) {
      expect(auf(ws, 'd3')).toEqual(['a', 'x']);
      einmal(ws);
    }
  });
  it('verlässt das letzte Portal einen Desk, bleibt er mit einem leeren', () => {
    const eins: Workspace = { ...start, panels: [P('a'), P('c', D2)] };
    const a = stampChanges(eins, { ...eins, panels: [P('a'), P('c'), { id: 'leer', name: 'Portal 7', tabs: [{ id: 'l' }], activeTab: 'l', win: D2 }] }, 100);
    const b = tut(eins, { windows: [{ id: D2, name: 'Neu' }] }, 900);
    for (const ws of beide(a, b)) {
      expect(ws.windows).toEqual([{ id: D2, name: 'Neu' }]);
      expect(auf(ws)).toEqual(['a', 'c']);
      expect(auf(ws, D2)).toHaveLength(1);
    }
  });
});

describe('A488: Anordnung, Pads, Fenster', () => {
  const anord = (front: string, breit = 0.5) => ({ tree: { kind: 'leaf', id: 'A' + breit }, areas: { ['A' + breit]: { id: 'A' + breit, panels: ['a', 'b'], front } } }) as never;
  it('Mac und iPhone behalten ihre Anordnung (D5); Blättern im Stack zählt nicht', () => {
    const da = { ...start, layouts: { 'laptop:landscape:1': anord('a'), 'phone:portrait:1': anord('a') } };
    const a = tut(da, { layouts: { ...da.layouts, 'laptop:landscape:1': anord('a', 0.7) } }, 100);
    const b = tut(da, { layouts: { ...da.layouts, 'phone:portrait:1': anord('a', 0.3) }, panels: [...da.panels, P('f')] }, 900);
    for (const r of roh(a, b)) {
      expect(Object.keys(r.ws.layouts['laptop:landscape:1'].areas)).toEqual(['A0.7']);
      expect(Object.keys(r.ws.layouts['phone:portrait:1'].areas)).toEqual(['A0.3']);
    }
    expect(stampChanges(da, { ...da, layouts: { ...da.layouts, 'laptop:landscape:1': anord('b') } }, 5).sync).toBeUndefined();
  });
  it('Pads kommen mit ihrem Desk, ein Sheet liegt nur in einem Pad (D6)', () => {
    const mit = { ...start, pads: [{ id: 'p', desk: '', sheets: ['s', 'r'], active: 's' }] } as Workspace;
    const a = tut(mit, { pads: [{ id: 'p', desk: '', sheets: ['r'], active: 'r' }, { id: 'q', desk: D2, sheets: ['s'], active: 's' }] }, 100);
    for (const r of roh(a, tut(mit, { panels: [...start.panels, P('f')] }, 900))) {
      const sheets = r.ws.pads!.flatMap((p) => p.sheets);
      expect(sheets.sort()).toEqual(['r', 's']);
      expect(r.ws.pads!.every((p) => p.sheets.includes(p.active))).toBe(true);
    }
  });
  it('zwei Desk-Fenster auf einem Gerät: beide Zeiten bleiben', () => {
    const a = tut(start, { panels: [...start.panels, P('m')] }, 100);
    const b = tut(start, { windows: [{ id: D2, name: 'Neu' }] }, 200);
    const ws = mergeStale(start, a, b);
    expect(ws.sync?.t?.desks).toEqual({ '': { _: 100 }, [D2]: { _: 200 } });
    expect(unionSync({ t: { desks: { x: { _: 5 } } } }, { gone: { desks: { x: 9 } } })).toEqual({ gone: { desks: { x: 9 } } });
  });
  it('die Meldung nennt den Desk (D7)', () => {
    expect(SYNC_TEXT.merged(2, 'iPhone', 0, ['Main Desk'])).toContain('frühere Fassung von „Main Desk“ liegt in den Layouts');
    expect(SYNC_TEXT.merged(2, 'iPhone', 0)).not.toContain('Layouts');
  });
});

describe('A488: alle Desks laden zusammen neu', () => {
  it('nur bei einer neueren Fassung und je Fassung einmal', () => {
    const alt = '20261224T054725';
    const neu = '20261224T060000';
    expect(followBuild(alt, neu, null)).toBe(true);
    expect(followBuild(alt, neu, neu)).toBe(false);
    expect(followBuild(neu, alt, null)).toBe(false);
    for (const x of [alt, undefined, '', 'zzz']) expect(followBuild(alt, x, null)).toBe(false);
  });
});
