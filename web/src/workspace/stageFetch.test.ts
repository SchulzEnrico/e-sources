import { describe, expect, it } from 'vitest';
import type { ScreenSetup } from './screen';
import * as St from './stage';
import * as SF from './stageFetch';
import * as T from './tree';
import * as W from './workspace';
import * as Win from './windows';
import * as M from './move';

const MAIN: ScreenSetup = { cls: 'monitor', orientation: 'landscape', lines: 2 };
const W2: ScreenSetup = { ...MAIN, win: 'w2' };

/** Drei Portale: a und b im Main Desk, c in Desk 2; a ist die Stage des Main Desks auf allen Desks. */
function setup() {
  let ws = W.defaultWorkspace();
  const [a, b, c] = ws.panels.map((p) => p.id);
  ws = Win.moveToWindow(ws, [c], 'w2');
  ws = M.noteSetup(M.noteSetup(ws, W2), MAIN);
  ws = W.setArrangement(ws, MAIN, W.viewOf(ws, MAIN).arrangement!);
  ws = W.setArrangement(ws, W2, W.viewOf(ws, W2).arrangement!);
  const area = W.areaOf(W.viewOf(ws, MAIN), a)!;
  ws = W.addPanel(ws, MAIN, area);
  ws = W.renameArea(ws, MAIN, area, 'Recherche');
  ws = St.setStage(ws, '', area).ws;
  ws = St.editStage(ws, '', { fixed: true });
  ws = St.setAllDesks(ws, '', true, { side: 'left', f: 0.4 }).ws;
  return { ws, a, b, c };
}

describe('F-207 M9 „Hierher holen“ (V203)', () => {
  it('holt Stage samt Slot, an dieselbe Seite mit demselben Anteil, Rückgängig', () => {
    const { ws, a, b, c } = setup();
    const both = SF.stagePanels(ws, '', St.stageOf(ws, '')!.area);
    expect(both.length).toBe(2);
    expect(both.includes(a)).toBe(true);
    const r = SF.fetchStage(ws, W2);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.home).toBe('');
    expect(r.count).toBe(2);
    expect(r.ws.panels.find((p) => p.id === a)!.win).toBe('w2');
    expect(r.ws.panels.find((p) => p.id === b)!.win ?? '').toBe('');
    expect(St.stageOf(r.ws, '')).toBeUndefined();
    const st = St.stageOf(r.ws, 'w2')!;
    expect(st.area).toBe(r.area);
    expect(st.allDesks).toBe(true);
    expect(st.fixed).toBe(true);
    expect(st.share).toEqual({ side: 'left', f: 0.4 });
    expect(St.globalStage(r.ws)?.home).toBe('w2');
    const v = W.viewOf(r.ws, W2);
    expect(W.areaOf(v, a)).toBe(r.area);
    expect(W.areaOf(v, c)).not.toBe(r.area);
    // der Slot behält seinen Namen
    expect(W.areaLabel(r.ws, v.slots.find((x) => x.id === r.area)!)).toBe('Recherche');
    const rect = T.rects(v.tree).get(r.area)!;
    expect(rect.x).toBe(0);
    expect(Math.abs(rect.w - 0.4) < 1e-6).toBe(true);
    // im Heimat-Desk ist sie jetzt zu Gast
    expect(St.guestStage(r.ws, '', false)?.home).toBe('w2');
    const back = SF.restoreFetch(r.ws, r.undo);
    expect(back.panels.find((p) => p.id === a)!.win ?? '').toBe('');
    expect(St.globalStage(back)?.home).toBe('');
  });
  it('löst eine ruhende eigene Stage ab; im Heimat-Desk und ohne Stage auf allen Desks: nichts', () => {
    let { ws, c } = setup();
    ws = St.setStage(ws, 'w2', W.areaOf(W.viewOf(ws, W2), c)!).ws;
    const r = SF.fetchStage(ws, W2);
    expect(r.ok && r.replaced).toBe('w2');
    expect(SF.fetchStage(ws, MAIN)).toEqual({ ok: false, why: 'none' });
    expect(SF.fetchStage(St.setAllDesks(ws, '', false).ws, W2)).toEqual({ ok: false, why: 'none' });
  });
});
