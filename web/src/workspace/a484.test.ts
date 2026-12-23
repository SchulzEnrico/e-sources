import { describe, expect, it } from 'vitest';
import { deskHit, dropOnDesk, onWindow, toPage, topHit, undoDeskDrop } from './deskDrag';
import { layoutKey, type ScreenSetup } from './screen';
import { moveToWindow } from './windows';
import { AREA, rects } from './tree';
import type { Workspace } from './types';
import { addPanel, defaultWorkspace, setupFor, viewOf } from './workspace';

const M = (ws: Workspace): ScreenSetup => setupFor(ws, 'ultrawide' as never, 'landscape', '');
const Z = (ws: Workspace): ScreenSetup => setupFor(ws, 'ultrawide' as never, 'landscape', 'zwei');
/** Main Desk mit a, b, c und Desk 2 mit x, y */
function start(): Workspace {
  let ws: Workspace = { ...defaultWorkspace(), panels: [], layouts: {}, windows: [] };
  for (const id of ['a', 'b', 'c', 'x', 'y']) ws = addPanel(ws, M(ws), undefined, id);
  return moveToWindow(ws, ['x', 'y'], 'zwei');
}
const slots = (ws: Workspace, s: ScreenSetup) => viewOf(ws, s).slots.map((q) => q.panels.map((p) => p.id).join('+'));
const slotOf = (ws: Workspace, s: ScreenSetup, id: string) => viewOf(ws, s).slots.find((q) => q.panels.some((p) => p.id === id))!;
const winOf = (ws: Workspace, id: string) => ws.panels.find((p) => p.id === id)?.win ?? '';

describe('A484 (F-286): zwischen Desks ziehen', () => {
  it('Slot am Rand andocken: liegt links vom Ziel, der alte Desk rückt zusammen', () => {
    const ws = start();
    const r = dropOnDesk(ws, { ids: ['a'], whole: true }, M(ws), Z(ws), slotOf(ws, Z(ws), 'x').id, 'left')!;
    expect(winOf(r.ws, 'a')).toBe('zwei');
    expect(slots(r.ws, M(ws)).sort()).toEqual(['b', 'c']);
    const v = viewOf(r.ws, Z(ws));
    const rc = rects(v.arrangement!.tree);
    const a = rc.get(slotOf(r.ws, Z(ws), 'a').id)!;
    const x = rc.get(slotOf(r.ws, Z(ws), 'x').id)!;
    expect(a.x + a.w).toBeCloseTo(x.x, 5);
    expect(a.y).toBeCloseTo(x.y, 5);
  });
  it('an den Rand der ganzen Fläche', () => {
    const ws = start();
    const r = dropOnDesk(ws, { ids: ['a'], whole: true }, M(ws), Z(ws), AREA, 'top')!;
    const rc = rects(viewOf(r.ws, Z(ws)).arrangement!.tree).get(slotOf(r.ws, Z(ws), 'a').id)!;
    expect([rc.x, rc.y, rc.w]).toEqual([0, 0, 1]);
  });
  it('Z2: ganzer Slot auf die Mitte tauscht die Plätze', () => {
    const ws = start();
    const before = slotOf(ws, M(ws), 'a').rect;
    const r = dropOnDesk(ws, { ids: ['a'], whole: true }, M(ws), Z(ws), slotOf(ws, Z(ws), 'x').id, 'center')!;
    expect([winOf(r.ws, 'a'), winOf(r.ws, 'x')]).toEqual(['zwei', '']);
    expect(slotOf(r.ws, M(ws), 'x').rect).toEqual(before);
    expect(slots(r.ws, Z(ws)).sort()).toEqual(['a', 'y']);
  });
  it('Z2: einzelnes Portal aus einem Stack wird gestapelt', () => {
    const ws = start();
    const r = dropOnDesk(ws, { ids: ['a'], whole: false }, M(ws), Z(ws), slotOf(ws, Z(ws), 'x').id, 'center')!;
    expect(slotOf(r.ws, Z(ws), 'a').panels.map((p) => p.id).sort()).toEqual(['a', 'x']);
  });
  it('Z3: geht das letzte Portal, bleibt der Desk mit einem leeren Portal offen', () => {
    let ws = start();
    ws = dropOnDesk(ws, { ids: ['x'], whole: true }, Z(ws), M(ws), slotOf(ws, M(ws), 'a').id, 'left')!.ws;
    const r = dropOnDesk(ws, { ids: ['y'], whole: true }, Z(ws), M(ws), AREA, 'right')!;
    expect(r.ws.windows.map((w) => w.id)).toEqual(['zwei']);
    const left = r.ws.panels.filter((p) => p.win === 'zwei');
    expect(left.map((p) => p.id)).toEqual([r.undo.blank]);
    const back = undoDeskDrop(r.ws, r.undo);
    expect(back.panels.filter((p) => p.win === 'zwei').map((p) => p.id)).toEqual(['y']);
  });
  it('„Rückgängig“ stellt beide Desks genau wieder her', () => {
    const ws = start();
    for (const zone of ['left', 'center', 'bottom'] as const) {
      const r = dropOnDesk(ws, { ids: ['a'], whole: true }, M(ws), Z(ws), slotOf(ws, Z(ws), 'x').id, zone)!;
      const back = undoDeskDrop(r.ws, r.undo);
      for (const s of [M(ws), Z(ws)]) expect(viewOf(back, s).slots).toEqual(viewOf(ws, s).slots);
      expect(Object.keys(back.layouts).includes(layoutKey(Z(ws)))).toBe(Object.keys(ws.layouts).includes(layoutKey(Z(ws))));
    }
  });
  it('geht nicht: gleicher Desk, unbekanntes Ziel, feste Main Stage', () => {
    const ws = start();
    expect(dropOnDesk(ws, { ids: ['a'], whole: true }, M(ws), M(ws), slotOf(ws, M(ws), 'b').id, 'left')).toBeNull();
    expect(dropOnDesk(ws, { ids: ['a'], whole: true }, M(ws), Z(ws), 'weg', 'left')).toBeNull();
    const t = slotOf(ws, Z(ws), 'x').id;
    expect(deskHit(ws, { ids: ['a'], whole: true }, M(ws), Z(ws), { target: t, zone: 'center' }, t)?.ok).toBe(false);
    expect(deskHit(ws, { ids: ['a'], whole: true }, M(ws), Z(ws), { target: t, zone: 'left' }, t)?.ok).toBe(true);
  });
  it('Stelle auf dem Bildschirm in eine Stelle der Seite umrechnen', () => {
    const f = { screenX: -2568, screenY: 30, outerWidth: 1655, outerHeight: 969, innerWidth: 1655, innerHeight: 941 };
    expect(toPage(f, -2468, 158)).toEqual({ x: 100, y: 100 });
    expect(toPage(f, 100, 158)).toBeNull();
    expect(onWindow(f, -2468, 40)).toBe(true);
    const gross = { ...f, innerWidth: 1655 / 1.25, innerHeight: 941 / 1.25 };
    expect(toPage(gross, -2568 + 125, 58 + 125)!.x).toBeCloseTo(100);
  });
  it('liegen zwei Desks übereinander, gilt der zuletzt benutzte', () => {
    expect(topHit([{ win: 'a', focus: 5 }, { win: 'b', focus: 9 }])?.win).toBe('b');
    expect(topHit([])).toBeNull();
  });
});
