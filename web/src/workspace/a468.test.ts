/** A468 (F-200, Enrico 22.12. 14:22): Akzentfarbe im Entwickler-Modus je Portal */
import { describe, expect, it } from 'vitest';
import { DEV_COLORS, devColorAuto, devColorVars, parseDevView } from './dev';
import { contrast } from './look';
import { parseWorkspace } from './storage';
import { DEV_TEXT } from './terms';
import type { Workspace } from './types';
import { type Action, reducer } from './useWorkspace';
import { defaultWorkspace } from './workspace';

const run = (ws: Workspace, ...as: Action[]) => as.reduce(reducer, ws);
const dim = (hex: string, f: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');

describe('A468 Akzentfarbe im Entwickler-Modus', () => {
  it('jede Farbe ist auf Schwarz und auf ihrer eigenen Fläche gut lesbar und hat Namen und Erklärung', () => {
    for (const c of DEV_COLORS) {
      expect(contrast(c.hex, '#000000')).toBeGreaterThanOrEqual(6); // A469: Rot soll satt sein, darum 6 statt 7
      expect(contrast(dim(c.hex, parseFloat(devColorVars(c.id)['--devc-soft']) / 100), '#000000')).toBeGreaterThanOrEqual(4.5); // --muted
      expect(contrast(c.hex, dim(c.hex, 0.22))).toBeGreaterThanOrEqual(4.5); // --devc-fill
      expect(DEV_TEXT.colors[c.id]).toBeTruthy();
      expect(DEV_TEXT.colorHints[c.id]).toBeTruthy();
    }
  });
  it('ohne Wahl Grün, im Design „Terminal“ Weiß; das Stylesheet gilt', () => {
    expect(devColorAuto('dark')).toBe('green');
    expect(devColorAuto('terminal')).toBe('white');
    expect(devColorVars(undefined)).toEqual({});
    expect(devColorVars('rosa')).toEqual({});
    expect(devColorVars('amber')).toEqual({ '--devc': '#ffb02e', '--devc-rgb': '255, 176, 46', '--devc-soft': '78%' });
  });
  it('je Portal gespeichert, übersteht Aus- und Einschalten, Unbekanntes fällt weg', () => {
    let ws = defaultWorkspace();
    const [a, b] = ws.panels.map((p) => p.id);
    const view = (id: string) => ws.panels.find((p) => p.id === id)?.devView;
    ws = run(ws, { type: 'devPanel', id: a }, { type: 'devPanel', id: b }, { type: 'devView', id: a, color: 'magenta' }, { type: 'devView', id: a, grid: true });
    expect(view(a)).toEqual({ grid: true, color: 'magenta' });
    expect(view(b)).toBeUndefined();
    expect(parseWorkspace(JSON.parse(JSON.stringify(ws)))?.panels.find((p) => p.id === a)?.devView).toEqual({ grid: true, color: 'magenta' });
    ws = run(ws, { type: 'devPanel', id: a });
    expect(view(a)).toEqual({ color: 'magenta' });
    ws = run(ws, { type: 'devPanel', id: a });
    expect(view(a)).toEqual({ color: 'magenta' });
    ws = run(ws, { type: 'devView', id: a, color: null });
    expect(view(a)).toBeUndefined();
    expect(parseDevView({ color: 'rosa' })).toBeUndefined();
  });
});
