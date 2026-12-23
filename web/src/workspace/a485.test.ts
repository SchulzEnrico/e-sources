import { describe, expect, it } from 'vitest';
import { ZEN_VERSION } from '../../es-zen/src/model/feedback';
import { dropOnDesk, undoDeskDrop } from './deskDrag';
import { createView } from './notes';
import { dropPad, padSpot, undoPadDrop } from './padDrag';
import { createPad, deskPadsOn, padById, padsOn, placeOf } from './pads';
import type { ScreenSetup } from './screen';
import { blankPanel, dropTab, tabIndex, undoTabDrop } from './tabDrag';
import { rects } from './tree';
import type { Workspace } from './types';
import { APP_VERSION } from './version';
import { moveToWindow } from './windows';
import { TAB_MAX, addPanel, addTab, defaultWorkspace, setupFor, viewOf } from './workspace';

const M = (ws: Workspace): ScreenSetup => setupFor(ws, 'ultrawide' as never, 'landscape', '');
const Z = (ws: Workspace): ScreenSetup => setupFor(ws, 'ultrawide' as never, 'landscape', 'zwei');
/** Main Desk mit a (zwei Tabs) und b (ein Tab), Desk 2 mit x (ein Tab) und y (leer) */
function start(): Workspace {
  let ws: Workspace = { ...defaultWorkspace(), panels: [], layouts: {}, windows: [] };
  for (const id of ['a', 'b', 'x', 'y']) ws = addPanel(ws, M(ws), undefined, id);
  const fill = (id: string, urls: string[]) => {
    ws = { ...ws, panels: ws.panels.map((p) => (p.id === id ? { ...p, tabs: urls.map((u, i) => ({ id: `${id}${i}`, url: `https://${u}.de/` })), activeTab: `${id}0` } : p)) };
  };
  fill('a', ['eins', 'zwei']);
  fill('b', ['drei']);
  fill('x', ['vier']);
  return moveToWindow(ws, ['x', 'y'], 'zwei');
}
const P = (ws: Workspace, id: string) => ws.panels.find((p) => p.id === id)!;
const tabs = (ws: Workspace, id: string) => P(ws, id).tabs.map((t) => t.id);
const slot = (ws: Workspace, s: ScreenSetup, id: string) => viewOf(ws, s).slots.find((q) => q.panels.some((p) => p.id === id))!;

describe('A485 (F-286, Schritt 4): Tabs', () => {
  it('auf eine Tab-Leiste: zieht an dieser Stelle ein, im selben und im anderen Desk', () => {
    const ws = start();
    const same = dropTab(ws, { panel: 'a', id: 'a1' }, M(ws), M(ws), { kind: 'bar', panel: 'b', index: 0 }, 'n')!;
    expect([tabs(same.ws, 'a'), tabs(same.ws, 'b'), P(same.ws, 'b').activeTab]).toEqual([['a0'], ['a1', 'b0'], 'a1']);
    const far = dropTab(ws, { panel: 'a', id: 'a0' }, M(ws), Z(ws), { kind: 'bar', panel: 'x', index: 9 }, 'n')!;
    expect([tabs(far.ws, 'a'), tabs(far.ws, 'x')]).toEqual([['a1'], ['x0', 'a0']]);
    expect(undoTabDrop(far.ws, far.undo).panels).toEqual(ws.panels);
  });
  it('letzter Tab: das Portal bleibt leer stehen; ein leeres Portal gibt seinen Platz her', () => {
    const ws = start();
    const r = dropTab(ws, { panel: 'b', id: 'b0' }, M(ws), Z(ws), { kind: 'bar', panel: 'y', index: 0 }, 'n')!;
    expect(blankPanel(P(r.ws, 'b'))).toBe(true);
    expect(tabs(r.ws, 'y')).toEqual(['b0']);
    expect(undoTabDrop(r.ws, r.undo).panels).toEqual(ws.panels);
  });
  it('an den Rand: eigenes Portal genau dort, „Rückgängig“ nimmt es wieder weg', () => {
    const ws = start();
    for (const [to, target] of [[M(ws), 'b'], [Z(ws), 'x'], [M(ws), 'a']] as const) {
      const r = dropTab(ws, { panel: 'a', id: 'a1' }, M(ws), to, { kind: 'edge', target: slot(ws, to, target).id, zone: 'left' }, 'neu')!;
      expect([r.panel, tabs(r.ws, 'neu'), tabs(r.ws, 'a')]).toEqual(['neu', ['a1'], ['a0']]);
      const rc = rects(viewOf(r.ws, to).arrangement!.tree);
      const n = rc.get(slot(r.ws, to, 'neu').id)!;
      expect(n.x + n.w).toBeCloseTo(rc.get(slot(r.ws, to, target).id)!.x, 5);
      const back = undoTabDrop(r.ws, r.undo);
      expect(back.panels).toEqual(ws.panels);
      for (const s of [M(ws), Z(ws)]) expect(viewOf(back, s).slots).toEqual(viewOf(ws, s).slots);
    }
  });
  it('einziger Tab an den Rand: das ganze Portal wandert mit Namen', () => {
    const ws = start();
    const r = dropTab(ws, { panel: 'b', id: 'b0' }, M(ws), Z(ws), { kind: 'edge', target: slot(ws, Z(ws), 'x').id, zone: 'top' }, 'n')!;
    expect([P(r.ws, 'b').win, P(r.ws, 'b').name, r.ws.panels.length]).toEqual(['zwei', P(ws, 'b').name, 4]);
    expect(undoTabDrop(r.ws, r.undo).panels.map((p) => [p.id, p.win])).toEqual(ws.panels.map((p) => [p.id, p.win]));
    const own = slot(ws, M(ws), 'b').id;
    expect(dropTab(ws, { panel: 'b', id: 'b0' }, M(ws), M(ws), { kind: 'edge', target: own, zone: 'top' }, 'n')).toBeNull();
  });
  it('geht nicht: volles Portal, eigene Leiste, Mitte', () => {
    let ws = start();
    while (P(ws, 'x').tabs.length < TAB_MAX) ws = addTab(ws, 'x', 'https://voll.de/');
    const t = { panel: 'a', id: 'a0' };
    expect(dropTab(ws, t, M(ws), Z(ws), { kind: 'bar', panel: 'x', index: 0 }, 'n')).toBeNull();
    expect(dropTab(ws, t, M(ws), M(ws), { kind: 'bar', panel: 'a', index: 0 }, 'n')).toBeNull();
    expect(dropTab(ws, t, M(ws), M(ws), { kind: 'edge', target: slot(ws, M(ws), 'b').id, zone: 'center' }, 'n')).toBeNull();
  });
  it('Einfügestelle: im eigenen Portal zählt der gezogene Reiter nicht', () => {
    expect([tabIndex([10, 30, 50], 5), tabIndex([10, 30, 50], 35), tabIndex([10, 30, 50], 99)]).toEqual([0, 2, 3]);
    expect([tabIndex([10, 30, 50], 35, 0), tabIndex([10, 30, 50], 5, 2)]).toEqual([1, 0]);
  });
});

describe('A485 (F-286, Schritt 3): Pads und Sheets', () => {
  const place = { x: 0.1, y: 0.2, w: 0.3, h: 0.4 };
  function pads(): Workspace {
    let ws = start();
    for (const id of ['s1', 's2', 's3']) ws = createView(ws, 'todo', id, { id }).ws;
    ws = createPad(ws, '', ['s1', 's2'], { id: 'p', place }).ws;
    return createPad(ws, 'zwei', ['s3'], { id: 'q', place }).ws;
  }
  const d = { pad: 'p', desk: 'zwei', id: 'neu', area: 'float' as const };
  it('Z4: ganzes Pad mit allen Sheets, auch aus dem Notes & Docs Desk sichtbar im Source Desk', () => {
    const ws0 = pads();
    const ws = { ...ws0, pads: ws0.pads!.map((p) => (p.id === 'p' ? { ...p, notes: true as const } : p)) };
    const at = { ...place, x: 0.5 };
    const r = dropPad(ws, { ...d, place: at })!;
    expect(padById(r.ws, 'p')).toMatchObject({ desk: 'zwei', sheets: ['s1', 's2'] });
    expect(deskPadsOn(r.ws, 'zwei').at(-1)?.id).toBe('p');
    expect(placeOf(r.ws, 'zwei', 'p')).toEqual(at);
    const back = undoPadDrop(r.ws, r.undo);
    expect([back.pads, back.padDesks]).toEqual([ws.pads, ws.padDesks]);
  });
  it('ein Sheet: als Reiter in ein Pad dort oder als neues Pad', () => {
    const ws = pads();
    const into = dropPad(ws, { ...d, sheet: 's2', into: 'q' })!;
    expect([padById(into.ws, 'p')!.sheets, padById(into.ws, 'q')!.sheets]).toEqual([['s1'], ['s3', 's2']]);
    const own = dropPad(ws, { ...d, sheet: 's2', place })!;
    expect([own.id, padById(own.ws, 'neu')!.sheets, padsOn(own.ws, 'zwei').length]).toEqual(['neu', ['s2'], 2]);
    for (const r of [into, own]) expect(undoPadDrop(r.ws, r.undo).pads).toEqual(ws.pads);
  });
  it('einziges Sheet: das Pad wandert; als Reiter verschwindet das leere Pad, „Rückgängig“ holt es zurück', () => {
    const ws = pads();
    expect(dropPad(ws, { ...d, pad: 'q', desk: '', sheet: 's3', place })!.id).toBe('q');
    const r = dropPad(ws, { ...d, pad: 'q', desk: '', sheet: 's3', into: 'p' })!;
    expect(padById(r.ws, 'q')).toBeUndefined();
    expect(undoPadDrop(r.ws, r.undo).pads).toEqual(ws.pads);
    expect(dropPad(ws, { ...d, desk: '' })).toBeNull();
  });
  it('gleiche Größe in Pixeln, sonst kleiner und immer ganz im Desk', () => {
    const box = { w: 1000, h: 800, gap: 8 };
    const p = padSpot({ w: 392, h: 392, gx: 100, gy: 10 }, { x: 408, y: 218 }, box, { w: 260, h: 200 });
    expect(p).toEqual({ x: 0.3, y: 0.25, w: 0.4, h: 0.5 });
    expect(padSpot({ w: 2000, h: 1500, gx: 100, gy: 10 }, { x: 900, y: 700 }, box, { w: 260, h: 200 })).toEqual({ x: 0, y: 0, w: 1, h: 1 });
  });
});

describe('A485: behoben', () => {
  it('letztes Portal: Oberfläche und Reducer meinen dasselbe leere Portal, „Rückgängig“ räumt es weg', () => {
    let ws = start();
    ws = dropOnDesk(ws, { ids: ['x'], whole: true }, Z(ws), M(ws), slot(ws, M(ws), 'a').id, 'left')!.ws;
    const run = () => dropOnDesk(ws, { ids: ['y'], whole: true }, Z(ws), M(ws), slot(ws, M(ws), 'a').id, 'right', 'leer')!;
    const back = undoDeskDrop(run().ws, run().undo);
    expect(back.panels.filter((p) => p.win === 'zwei').map((p) => p.id)).toEqual(['y']);
  });
  it('ES-zen nennt in Meldungen dieselbe Version wie E-Sources', () => expect(ZEN_VERSION).toBe(APP_VERSION));
});
