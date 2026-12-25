import { describe, expect, it } from 'vitest';
import { placePad, undoPadDrop } from './padDrag';
import { createPad, padById, padsOn, placeOf, setNotesOnly } from './pads';
import { createView } from './notes';
import * as NT from './noteTree';
import { hasLeaf, leaves } from './tree';
import { defaultWorkspace } from './workspace';
import type { Workspace } from './types';

/** A513 (F-206, Option C2): Pads im Lageplan des Cockpits „Notizen“ ziehen. */
const KEY = 'laptop:landscape';
const half = { x: 0, y: 0, w: 0.5, h: 1 };
function start(): Workspace {
  let ws = { ...defaultWorkspace(), pads: [], padDesks: undefined } as Workspace;
  for (const id of ['p', 'q']) {
    const v = createView(ws, 'todo', `Liste ${id}`, { id: `v${id}` });
    ws = createPad(v.ws, '', [v.id], { id, place: { x: 0.5, y: 0, w: 0.5, h: 0.5 } }).ws;
  }
  return ws;
}

describe('A513: Pad im Lageplan ablegen', () => {
  it('anderer Platz auf demselben Desk: kommt nach oben, „Rückgängig“ stellt Platz und Reihenfolge her', () => {
    const ws = start();
    const r = placePad(ws, { pad: 'p', desk: '', area: 'float', place: half })!;
    expect(placeOf(r.ws, '', 'p')).toEqual(half);
    expect(padsOn(r.ws, '').map((x) => x.id)).toEqual(['q', 'p']);
    const back = undoPadDrop(r.ws, r.undo);
    expect(back.pads).toEqual(ws.pads);
    expect(back.padDesks).toEqual(ws.padDesks);
  });
  it('gleicher Platz oder unbekanntes Pad: nichts', () => {
    const ws = start();
    expect(placePad(ws, { pad: 'p', desk: '', area: 'float', place: { x: 0.5, y: 0, w: 0.5, h: 0.5 } })).toBeNull();
    expect(placePad(ws, { pad: 'p', desk: '', area: 'float' })).toBeNull();
    expect(placePad(ws, { pad: 'weg', desk: '', area: 'float', place: half })).toBeNull();
  });
  it('ins Dock und wieder heraus an die gewählte Stelle', () => {
    const ws = start();
    const a = placePad(ws, { pad: 'p', desk: '', area: 'float', dock: true })!;
    expect(padById(a.ws, 'p')!.docked).toBe(true);
    expect(placePad(a.ws, { pad: 'p', desk: '', area: 'float', dock: true })).toBeNull();
    const b = placePad(a.ws, { pad: 'p', desk: '', area: 'float', place: half })!;
    expect([padById(b.ws, 'p')!.docked, placeOf(b.ws, '', 'p')]).toEqual([undefined, half]);
    expect(undoPadDrop(b.ws, b.undo).pads).toEqual(a.ws.pads);
  });
  it('auf einen anderen Desk mit Platz, auch gleich ins Dock dort; der alte Platz entfällt', () => {
    const ws = start();
    const r = placePad(ws, { pad: 'p', desk: 'zwei', area: 'float', place: half })!;
    expect([padById(r.ws, 'p')!.desk, placeOf(r.ws, 'zwei', 'p'), placeOf(r.ws, '', 'p')]).toEqual(['zwei', half, undefined]);
    const back = undoPadDrop(r.ws, r.undo);
    expect([back.pads, back.padDesks]).toEqual([ws.pads, ws.padDesks]);
    const d = placePad(ws, { pad: 'p', desk: 'zwei', area: 'float', dock: true })!;
    expect([padById(d.ws, 'p')!.desk, padById(d.ws, 'p')!.docked]).toEqual(['zwei', true]);
  });
  it('aus dem Notes & Docs Desk auf einen Slot: gehört dann zu „Sources“', () => {
    const ws = setNotesOnly(start(), ['p'], true);
    const r = placePad(ws, { pad: 'p', desk: '', area: 'float', place: { x: 0.5, y: 0, w: 0.5, h: 0.5 } })!;
    expect(padById(r.ws, 'p')!.notes).toBeUndefined();
    expect(padById(undoPadDrop(r.ws, r.undo), 'p')!.notes).toBe(true);
  });
  it('Notes & Docs Desk: neue Stelle im Baum, „Rückgängig“ stellt ihn her', () => {
    let ws = setNotesOnly(start(), ['p', 'q'], true);
    ws = NT.setNoteTree(ws, '', NT.gridTree(['p', 'q']), KEY);
    const tree = NT.moveInTree(NT.noteTreeOf(ws, '', KEY)!, 'p', 'q', 'bottom');
    const r = placePad(ws, { pad: 'p', desk: '', area: 'notes', tree: { tree, key: KEY } })!;
    const now = NT.noteTreeOf(r.ws, '', KEY)!;
    expect(hasLeaf(now, 'p') && leaves(now)).toEqual(['q', 'p']);
    expect(NT.noteTreeOf(undoPadDrop(r.ws, r.undo), '', KEY)).toEqual(NT.noteTreeOf(ws, '', KEY));
    expect(placePad(r.ws, { pad: 'p', desk: '', area: 'notes', tree: { tree: now, key: KEY } })).toBeNull();
  });
});
