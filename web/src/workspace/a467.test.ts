/** A467 (F-200, Doc A466): „Untersuchen“ als eigener Slot; Lineal folgt dem Raster (Enrico 22.12. 13:33) */
import { describe, expect, it } from 'vitest';
import * as Dv from './dev';
import { deskFocusOf, focusOf } from './focus';
import * as IP from './inspectPlace';
import { parseWorkspace } from './storage';
import { viewOf, areaOf, defaultWorkspace, tabLabel, navigatePanel, toggleDevPanel, setupFor, TAB_MAX } from './workspace';
import * as T from './tree';
import type { Workspace } from './types';
import { type Action, reducer } from './useWorkspace';

const start = () => {
  let ws = defaultWorkspace();
  const setup = setupFor(ws, 'monitor', 'landscape');
  const [a, b] = ws.panels.map((p) => p.id);
  for (const id of [a, b]) ws = toggleDevPanel(navigatePanel(ws, id, `https://${id}.example`), id);
  return { ws, setup, a, b };
};
const run = (ws: Workspace, ...as: Action[]) => as.reduce(reducer, ws);
const rects = (ws: Workspace, setup: ReturnType<typeof start>['setup']) => T.rects(viewOf(ws, setup).tree!);
const on = (ws: Workspace, id: string) => ws.panels.find((p) => p.id === id)?.devView?.inspect;

describe('A467 Untersuchen als eigener Slot', () => {
  it('daneben: Slot rechts, teilt die Fläche des Portals, und gibt sie beim Schließen zurück', () => {
    const { ws, setup, a } = start();
    const before = rects(ws, setup).get(areaOf(viewOf(ws, setup), a)!)!;
    const open = run(ws, { type: 'inspectOpen', id: a, setup, beside: true });
    const host = IP.inspectHost(open)!;
    const r = rects(open, setup);
    const pa = r.get(areaOf(viewOf(open, setup), a)!)!;
    const ph = r.get(areaOf(viewOf(open, setup), host.id)!)!;
    expect(pa.w).toBeCloseTo(before.w / 2);
    expect(ph.x).toBeCloseTo(pa.x + pa.w);
    expect(tabLabel(host.tabs[0], open)).toBe(open.panels.find((p) => p.id === a)!.name);
    const shut = run(open, { type: 'closeTab', id: host.id, tab: host.tabs[0].id });
    expect(on(shut, a)).toBeUndefined();
    expect(shut.panels.length).toBe(ws.panels.length);
    expect(rects(shut, setup).get(areaOf(viewOf(shut, setup), a)!)).toEqual(before);
  });
  it('ein Slot je Desk, je Portal ein Reiter; beim Ortswechsel ziehen alle mit', () => {
    const { ws, setup, a, b } = start();
    const open = run(ws, { type: 'inspectOpen', id: a, setup, beside: true }, { type: 'inspectOpen', id: b, setup, beside: true });
    expect(open.panels.length).toBe(ws.panels.length + 1);
    expect(IP.inspectHost(open)!.tabs.map((t) => t.inspect)).toEqual([a, b]);
    const inside = run(open, { type: 'inspectPlace', id: a, setup, beside: false });
    expect(inside.panels.length).toBe(ws.panels.length);
    expect([on(inside, a), on(inside, b)]).toEqual(['elements', 'elements']);
    const back = run(inside, { type: 'inspectPlace', id: a, setup, beside: true });
    const host = IP.inspectHost(back)!;
    expect(host.tabs.length).toBe(2);
    expect(host.tabs.find((t) => t.id === host.activeTab)!.inspect).toBe(a);
  });
  it('Portal zu, „</>“ aus oder Slot zu: der Reiter geht mit, der andere bleibt', () => {
    const { ws, setup, a, b } = start();
    const open = run(ws, { type: 'inspectOpen', id: a, setup, beside: true }, { type: 'inspectOpen', id: b, setup, beside: true });
    expect(IP.inspectHost(run(open, { type: 'devPanel', id: a }))!.tabs.map((t) => t.inspect)).toEqual([b]);
    expect(IP.inspectHost(run(open, { type: 'remove', id: a, setup }))!.tabs.map((t) => t.inspect)).toEqual([b]);
    const gone = run(open, { type: 'remove', id: IP.inspectHost(open)!.id, setup });
    expect([on(gone, a), on(gone, b)]).toEqual([undefined, undefined]);
    expect(gone.closed ?? []).toEqual([]);
    expect(IP.inspectHost(run(open, { type: 'devPanel', id: a }, { type: 'devPanel', id: b }))).toBeUndefined();
  });
  it('eine Adresse im Reiter beendet das Untersuchen, der Verweis bleibt nicht zurück', () => {
    const { ws, setup, a } = start();
    const open = run(ws, { type: 'inspectOpen', id: a, setup, beside: true });
    const next = run(open, { type: 'setUrl', id: IP.inspectHost(open)!.id, url: 'https://x.example' });
    expect(on(next, a)).toBeUndefined();
    expect(next.panels.some((p) => p.tabs.some((t) => t.inspect))).toBe(false);
  });
  it('ein geholter Stand bleibt unverändert, Reiter überleben Speichern und Laden', () => {
    const { ws, setup, a } = start();
    const open = run(ws, { type: 'inspectOpen', id: a, setup, beside: true });
    expect(run(ws, { type: 'remote', ws: open })).toBe(open);
    expect(IP.inspectHost(parseWorkspace(JSON.parse(JSON.stringify(open)))!)!.tabs[0].inspect).toBe(a);
  });
  it('zählt nicht in der Fokusanzeige', () => {
    const { ws, setup, a, b } = start();
    const open = run(ws, { type: 'inspectOpen', id: a, setup, beside: true }, { type: 'inspectOpen', id: b, setup, beside: true });
    expect(focusOf(open)).toEqual(focusOf(ws));
    expect(deskFocusOf(open, '')).toEqual(deskFocusOf(ws, ''));
  });
  it('höchstens neun Reiter, sonst geht es daneben nicht', () => {
    const { ws, setup, a, b } = start();
    const open = run(ws, { type: 'inspectOpen', id: a, setup, beside: true });
    const host = IP.inspectHost(open)!;
    const full = { ...open, panels: open.panels.map((p) => (p.id === host.id ? { ...p, tabs: [...p.tabs, ...Array.from({ length: TAB_MAX - 1 }, (_, i) => ({ id: `t${i}` }))] } : p)) };
    expect(IP.openBeside(full, setup, b)).toBeNull();
  });
  it('das schwebende Fenster lässt die Main Stage frei', () => {
    const s = { x: 500, y: 100, w: 460, h: 560 };
    const hit = (r: IP.Rect, o: IP.Rect) => r.x < o.x + o.w && o.x < r.x + r.w && r.y < o.y + o.h && o.y < r.y + r.h;
    expect(IP.floatRect(s, 1440, 900)).toEqual(s);
    const stage = { x: 300, y: 60, w: 700, h: 800 };
    const r = IP.floatRect(s, 1440, 900, stage)!;
    expect(hit(r, stage)).toBe(false);
    expect(r.w).toBeGreaterThanOrEqual(IP.FLOAT_MIN.w);
    expect(IP.floatRect(s, 1440, 900, { x: 100, y: 60, w: 1240, h: 820 })).toBeNull();
    expect(IP.parsePrefs({ place: 'quatsch', w: 5 })).toMatchObject({ place: 'beside', w: IP.FLOAT_MIN.w });
  });
});

describe('A467 Lineal und Raster', () => {
  it('jeder Strich des Lineals liegt auf einer Rasterlinie, jede Zahl auf einer kräftigen – in jedem Zoom', () => {
    for (const f of [0.1, 0.3, 0.5, 1, 1.25, 2, 4]) {
      const g = Dv.devGridStep(f);
      const r = Dv.rulerSteps(f, true);
      expect(r.minor).toBe(g.step);
      expect(r.label % g.major).toBe(0);
      expect(r.label * f).toBeGreaterThanOrEqual(50);
    }
    expect(Dv.rulerSteps(1, true)).toEqual({ minor: 8, mid: 32, major: 64, label: 64 });
    expect(Dv.rulerSteps(1).label).toBe(100);
  });
});
