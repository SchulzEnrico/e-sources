import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import { fromOldWriter, keepNewTabFields, onlyDeviceChanged, ownPruefDevice, stampWs } from './storage';
import { PRUEFLISTE_VIEW } from './pruefliste';
import type { Workspace } from './types';

/**
 * V348 – Regel „Ein älteres Fenster löscht nichts, was es nicht kennt“ (Befund Enrico 09.12. 08:32: Ordner-Tab sprang
 * sofort zurück, ein Fenster mit älterem Stand schrieb jede Änderung ohne das Feld `folder` zurück).
 */
const WS0 = W.defaultWorkspace();
const base = (tabs: Workspace['panels'][number]['tabs']): Workspace => {
  const ws = WS0;
  const p = ws.panels[0];
  return { ...ws, panels: [{ ...p, tabs, activeTab: tabs[0].id }, ...ws.panels.slice(1)] };
};

describe('V348 ältere Fassung schreibt mit', () => {
  it('Kennung: eigene Stände tragen _w, fremde ohne gelten als älter', () => {
    const ws = base([{ id: 't1' }]);
    expect(fromOldWriter(stampWs(ws))).toBe(false);
    expect(fromOldWriter(JSON.stringify(ws))).toBe(true);
    expect(fromOldWriter(null)).toBe(false);
    expect(fromOldWriter('kaputt')).toBe(false);
    // die Kennung zählt nicht als Änderung (Abgleich-Regel F-121)
    expect(onlyDeviceChanged(stampWs(ws), ws)).toBe(true);
  });
  it('leerer Tab der älteren Fassung behält hier Ordner, Seite und Löschen bleiben', () => {
    const mine = base([{ id: 't1', folder: '.' }, { id: 't2', folder: 'x.pdf' }, { id: 't3', doc: 'd' }]);
    const theirs = base([{ id: 't1' }, { id: 't2', url: 'https://example.org/' }, { id: 't4' }]);
    const out = keepNewTabFields(mine, theirs);
    expect(out.panels[0].tabs).toEqual([{ id: 't1', folder: '.' }, { id: 't2', url: 'https://example.org/' }, { id: 't4' }]);
    expect(out.panels.slice(1)).toEqual(theirs.panels.slice(1));
  });
  it('nichts zu behalten: derselbe Stand (kein Zurückschreiben nötig)', () => {
    const mine = base([{ id: 't1' }]);
    const theirs = base([{ id: 't1', url: 'https://example.org/' }]);
    expect(keepNewTabFields(mine, theirs)).toBe(theirs);
  });
});

// V348 (Befund Enrico 10:20): Prüfliste nur auf eigenen Geräten – nicht als erste Anzeige auf einem fremden Rechner
describe('V348 Prüfliste nur auf eigenen Geräten', () => {
  const mem = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
    setItem: (k: string, v: string) => void mem.set(k, String(v)),
    removeItem: (k: string) => void mem.delete(k),
  };
  it('frischer fremder Browser: keine Prüfliste', () => {
    mem.clear();
    expect(ownPruefDevice(base([{ id: 't1' }]))).toBe(false);
  });
  it('eigenes Gerät: Prüfliste schon da, Merker da oder Abgleich verbunden', () => {
    mem.clear();
    const ws = base([{ id: 't1' }]);
    expect(ownPruefDevice({ ...ws, noteViews: [{ id: PRUEFLISTE_VIEW } as never] })).toBe(true);
    mem.set('esource.pruefliste.v2', '{}');
    expect(ownPruefDevice(ws)).toBe(true);
    mem.clear();
    mem.set('esource.gist.v1', JSON.stringify({ token: 'x' }));
    expect(ownPruefDevice(ws)).toBe(true);
    mem.set('esource.gist.v1', JSON.stringify({ token: '' }));
    expect(ownPruefDevice(ws)).toBe(false);
  });
});
