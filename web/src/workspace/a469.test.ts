/** A469 (F-200, Enrico 22.12. 14:46 „fehlen weitere Farben, z. B. Rot“ und 14:47 „die letzte eingestellte Farbe … auch wieder an“) */
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEV_COLORS, lastDevColor, saveLastDevColor } from './dev';
import { parseWorkspace } from './storage';
import type { Workspace } from './types';
import { type Action, reducer } from './useWorkspace';
import { defaultWorkspace } from './workspace';

const run = (ws: Workspace, ...as: Action[]) => as.reduce(reducer, ws);
const reload = (ws: Workspace) => parseWorkspace(JSON.parse(JSON.stringify(ws)))!;
const view = (ws: Workspace, id: string) => ws.panels.find((p) => p.id === id)?.devView;

const store = (search: string) => {
  const m = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) });
  vi.stubGlobal('location', { search });
  return m;
};
afterEach(() => vi.unstubAllGlobals());

describe('A469 Farbe im Entwickler-Modus', () => {
  it('Rot, Orange, Gelb, Blau und Violett stehen zur Wahl, keine Farbe doppelt', () => {
    const ids = DEV_COLORS.map((c) => c.id as string);
    for (const id of ['red', 'orange', 'yellow', 'blue', 'violet']) expect(ids).toContain(id);
    expect(new Set(DEV_COLORS.map((c) => c.hex)).size).toBe(ids.length);
  });
  it('aus, neu geladen, wieder an: die Farbe ist noch da, Raster und Gerät nicht', () => {
    const ws0 = defaultWorkspace();
    const a = ws0.panels[0].id;
    let ws = run(ws0, { type: 'devPanel', id: a }, { type: 'devView', id: a, color: 'red', grid: true }, { type: 'devPanel', id: a });
    ws = reload(ws);
    expect(view(ws, a)).toEqual({ color: 'red' });
    ws = run(ws, { type: 'devPanel', id: a, color: 'blue' });
    expect(view(ws, a)).toEqual({ color: 'red' }); // eigene Wahl geht vor
  });
  it('ein Portal ohne eigene Wahl nimmt beim Einschalten die zuletzt gewählte Farbe', () => {
    const ws0 = defaultWorkspace();
    const a = ws0.panels[0].id;
    expect(view(run(ws0, { type: 'devPanel', id: a, color: 'violet' }), a)).toEqual({ color: 'violet' });
    expect(view(run(ws0, { type: 'devPanel', id: a }), a)).toBeUndefined();
  });
  it('merkt sich die letzte Farbe je Gerät, im Testmodus nicht; Unbekanntes fällt weg', () => {
    const m = store('');
    expect(lastDevColor()).toBeUndefined();
    saveLastDevColor('red');
    expect(lastDevColor()).toBe('red');
    m.set('esource.devcolor.v1', 'rosa');
    expect(lastDevColor()).toBeUndefined();
    const t = store('?test=slot');
    saveLastDevColor('red');
    expect(t.size).toBe(0);
  });
  it('Fehler tragen nicht nur Farbe, die Nebenschrift folgt der gewählten Farbe', () => {
    const css = String(readFileSync('src/App.css', 'utf8'));
    expect(css).toMatch(/li\.insp__log--error \{[^}]*box-shadow: inset 3px/);
    expect(css).toContain('var(--devc) var(--devc-soft, 78%)');
  });
});
