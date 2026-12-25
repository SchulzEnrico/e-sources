import { beforeEach, describe, expect, it } from 'vitest';
import * as W from './workspace';
import { TAB_SINCE, VIEW_SINCE, WS_SINCE, WORKSPACE_KEY, WRITER_MARK, WRITER_REV, fromOldWriter, keepNewTabFields, loadWorkspace, saveWorkspace, stampWs, writerRev } from './storage';
import type { DevView, Tab, Workspace } from './types';

/**
 * A470 – Regel V348 „Ein älteres Fenster löscht nichts, was es nicht kennt“ gilt auch zwischen neueren Fassungen.
 * Befund beim Online-Prüfen von A469: Ein offenes Fenster mit älterer Fassung schrieb 0,4 s nach „Untersuchen“ den Stand
 * ohne Farbe und ohne den Reiter zurück. Die Kennung `_w` war seit V348 immer 1 und verriet es nicht.
 */
const mem = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
  setItem: (k: string, v: string) => void mem.set(k, String(v)),
  removeItem: (k: string) => void mem.delete(k),
};
const WS0 = W.defaultWorkspace();
const make = (tab: Partial<Tab>, dev?: boolean, devView?: DevView): Workspace => {
  const { dev: _d, devView: _v, ...p } = WS0.panels[0]; // eslint-disable-line @typescript-eslint/no-unused-vars
  return { ...WS0, panels: [{ ...p, tabs: [{ id: 't1', ...tab }], activeTab: 't1', ...(dev ? { dev } : {}), ...(devView ? { devView } : {}) }, ...WS0.panels.slice(1)] };
};
/** so schreibt eine Fassung von V348 bis A469 */
const old1 = (ws: Workspace) => JSON.stringify({ ...ws, [WRITER_MARK]: 1 });

describe('A470 ältere Fassung mit Kennung schreibt mit', () => {
  beforeEach(() => mem.clear());
  it('erkennt den Stand der schreibenden Fassung', () => {
    expect(writerRev(JSON.stringify(WS0))).toBe(0);
    expect(writerRev(old1(WS0))).toBe(1);
    expect(writerRev(stampWs(WS0))).toBe(WRITER_REV);
    expect(fromOldWriter(old1(WS0))).toBe(true);
    expect(fromOldWriter(stampWs(WS0))).toBe(false);
    expect(fromOldWriter(null)).toBe(false);
    expect(Math.max(...Object.values(TAB_SINCE), ...Object.values(VIEW_SINCE), ...Object.values(WS_SINCE))).toBe(WRITER_REV);
  });
  it('Reiter „Untersuchen“ und Farbe bleiben', () => {
    const out = keepNewTabFields(make({ inspect: 'p' }, true, { inspect: 'elements', color: 'red' }), make({}, true, { inspect: 'elements' }), 1);
    expect(out.panels[0].tabs).toEqual([{ id: 't1', inspect: 'p' }]);
    expect(out.panels[0].devView).toEqual({ inspect: 'elements', color: 'red' });
  });
  it('Farbe bleibt auch, wenn dort der Entwickler-Modus ausgeschaltet wurde', () => {
    const out = keepNewTabFields(make({}, true, { color: 'red' }), make({}), 1);
    expect(out.panels[0].dev).toBeUndefined();
    expect(out.panels[0].devView).toEqual({ color: 'red' });
  });
  it('was die ältere Fassung kennt, gilt: geleerter Tab bleibt leer, andere Farbe zählt', () => {
    const emptied = make({});
    expect(keepNewTabFields(make({ url: 'https://example.org/' }), emptied, 1)).toBe(emptied);
    expect(keepNewTabFields(make({}, true, { color: 'red' }), make({}, true, { color: 'cyan' }), 1).panels[0].devView).toEqual({ color: 'cyan' });
  });
  it('auch beim Speichern nach verpasstem Ereignis', () => {
    mem.set(WORKSPACE_KEY, stampWs(make({ url: 'https://example.org/' }, true, { color: 'red' })));
    const mine = loadWorkspace();
    saveWorkspace(mine);
    const theirs = make({ url: 'https://example.org/' }, true, { grid: true });
    mem.set(WORKSPACE_KEY, old1(theirs));
    const out = saveWorkspace({ ...mine, nextNumber: mine.nextNumber + 1 });
    expect(out.panels[0].devView).toEqual({ grid: true, color: 'red' });
    expect(writerRev(mem.get(WORKSPACE_KEY)!)).toBe(WRITER_REV);
  });
});
