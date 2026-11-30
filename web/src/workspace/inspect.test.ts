import { describe, expect, it } from 'vitest';
import * as I from './inspect';
import { parseDevView, devDeviceOf } from './dev';
import * as W from './workspace';

describe('V210 F-200 Untersuchen – Ursprung und Umleitung', () => {
  it('gleicher Ursprung: gleiche Herkunft und relative Adressen', () => {
    expect(I.sameOrigin('https://schulzenrico.github.io/', 'https://schulzenrico.github.io')).toBe(true);
    expect(I.sameOrigin('https://schulzenrico.github.io/e-sources/x', 'https://schulzenrico.github.io')).toBe(true);
    expect(I.sameOrigin('/vorschau/4000/', 'http://localhost:2910')).toBe(true);
    expect(I.sameOrigin('https://www.spiegel.de/', 'https://schulzenrico.github.io')).toBe(false);
    expect(I.sameOrigin('//evil.example/', 'http://localhost:2910')).toBe(false);
    expect(I.sameOrigin(undefined, 'http://localhost:2910')).toBe(false);
  });
  it('Umleitung nur für localhost-Ports, nicht für E-Sources selbst', () => {
    expect(I.previewUrl('http://localhost:4000/projekte/?a=1#oben')).toBe('/vorschau/4000/projekte/?a=1#oben');
    expect(I.previewUrl('http://127.0.0.1:5173')).toBe('/vorschau/5173/');
    expect(I.previewUrl('http://localhost:2910/')).toBeUndefined();
    expect(I.previewUrl('https://www.spiegel.de/')).toBeUndefined();
    expect(I.previewTarget('/vorschau/4000/a/b.css')).toEqual({ port: 4000, rest: '/a/b.css' });
    expect(I.previewTarget('/vorschau/4000')).toEqual({ port: 4000, rest: '/' });
    expect(I.previewTarget('/vorschau/abc/')).toBeUndefined();
    expect(I.previewTarget('/vorschau/99999/')).toBeUndefined();
  });
});

describe('V210 F-200 Untersuchen – Baum und Tastatur', () => {
  const tree: I.InspectNode[] = [
    { key: '0', label: 'html', kids: [
      { key: '0.0', label: 'head', kids: [] },
      { key: '0.1', label: 'body', kids: [{ key: '0.1.0', label: 'main', kids: [] }] },
    ] },
  ];
  it('Name wie in den Entwicklerwerkzeugen', () => {
    expect(I.nodeLabel('DIV', 'kopf', ['a', 'b'])).toBe('div#kopf.a.b');
    expect(I.nodeLabel('p', undefined, ['a', 'b', 'c', 'd'])).toBe('p.a.b.c…');
  });
  it('nur aufgeklappte Knoten zeigen Kinder', () => {
    expect(I.treeRows(tree, new Set()).map((r) => r.key)).toEqual(['0']);
    const rows = I.treeRows(tree, new Set(['0', '0.1']));
    expect(rows.map((r) => `${r.key}:${r.depth}`)).toEqual(['0:1', '0.0:2', '0.1:2', '0.1.0:3']);
    expect(rows[3].parent).toBe('0.1');
  });
  it('Pfeiltasten wie im WAI-ARIA-Baum', () => {
    const open = new Set(['0']);
    const rows = I.treeRows(tree, open);
    expect(I.treeKey(rows, '0', 'ArrowDown', open)).toEqual({ focus: '0.0' });
    expect(I.treeKey(rows, '0.1', 'ArrowRight', open)).toEqual({ focus: '0.1', toggle: '0.1' });
    expect(I.treeKey(rows, '0', 'ArrowRight', open)).toEqual({ focus: '0.0' });
    expect(I.treeKey(rows, '0.0', 'ArrowLeft', open)).toEqual({ focus: '0' });
    expect(I.treeKey(rows, '0', 'ArrowLeft', open)).toEqual({ focus: '0', toggle: '0' });
    expect(I.treeKey(rows, '0.0', 'End', open)).toEqual({ focus: '0.1' });
    expect(I.treeKey(rows, '0.1', 'a', open)).toBeUndefined();
    expect(I.ancestorsOf('0.1.0')).toEqual(['0', '0.1']);
  });
});

describe('V210 F-200 Untersuchen – Kontrast (WCAG)', () => {
  it('Farben lesen', () => {
    expect(I.parseColor('rgb(255, 0, 0)')).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(I.parseColor('rgba(0, 0, 0, 0.5)')).toEqual({ r: 0, g: 0, b: 0, a: 0.5 });
    expect(I.parseColor('rgb(10 20 30 / 50%)')).toEqual({ r: 10, g: 20, b: 30, a: 0.5 });
    expect(I.parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(I.parseColor('transparent')?.a).toBe(0);
    expect(I.parseColor('blau')).toBeNull();
  });
  it('Schwarz auf Weiß = 21, Grau #767676 auf Weiß knapp AA', () => {
    const w = I.parseColor('#ffffff')!;
    expect(I.contrastRatio(I.parseColor('#000')!, w)).toBe(21);
    const r = I.contrastRatio(I.parseColor('#767676')!, w);
    expect(r).toBeGreaterThanOrEqual(4.5);
    expect(I.contrastGrade(r, false)).toBe('AA');
    expect(I.contrastGrade(3.2, false)).toBe('zu gering');
    expect(I.contrastGrade(3.2, true)).toBe('AA');
    expect(I.contrastGrade(7.1, false)).toBe('AAA');
    expect(I.isLargeText(24, 400)).toBe(true);
    expect(I.isLargeText(19, 700)).toBe(true);
    expect(I.isLargeText(19, 400)).toBe(false);
  });
  it('Hintergrund: erster deckender von innen nach außen, sonst Weiß', () => {
    expect(I.effectiveBackground(['rgba(0, 0, 0, 0)', 'rgb(0, 0, 0)'])).toEqual({ r: 0, g: 0, b: 0, a: 1 });
    expect(I.effectiveBackground([undefined, 'transparent'])).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(I.effectiveBackground(['rgba(0, 0, 0, 0.5)']).r).toBe(128);
    expect(I.rgbText({ r: 255, g: 0, b: 16, a: 1 })).toBe('#ff0010');
  });
});

describe('V210 F-200 Untersuchen – Stile, Quelltext, Konsole', () => {
  it('Box-Modell rechnet Rahmen und Innenabstand aus der Größe heraus', () => {
    const cs = { 'margin-top': '8px', 'margin-right': '0px', 'margin-bottom': '8px', 'margin-left': '0px', 'border-top-width': '1px', 'border-right-width': '1px', 'border-bottom-width': '1px', 'border-left-width': '1px', 'padding-top': '4px', 'padding-right': '12px', 'padding-bottom': '4px', 'padding-left': '12px' };
    const b = I.boxModel(cs, { w: 226, h: 50 });
    expect(b.margin).toEqual([8, 0, 8, 0]);
    expect(b.w).toBe(200);
    expect(b.h).toBe(40);
  });
  it('Stile: Nichtssagendes fällt weg, Wichtiges bleibt', () => {
    const rows = I.styleRows({ display: 'block', position: 'static', opacity: '1', 'z-index': 'auto', color: 'rgb(0, 0, 0)', 'font-size': '16px' });
    expect(rows.map((r) => r.key)).toEqual(['display', 'position', 'font-size', 'color', 'opacity']);
  });
  it('Quelltext mit Zeilennummern und Suche', () => {
    const t = '<html>\n<body>\n<h1>Hallo</h1>\n</body>';
    expect(I.sourceLines(t)).toHaveLength(4);
    expect(I.sourceLines(t, 'BODY').map((l) => l.n)).toEqual([2, 4]);
  });
  it('Konsole: Werte lesbar, höchstens 300, Zähler', () => {
    expect(I.fmtValue({ a: 1 })).toBe('{"a":1}');
    expect(I.fmtValue(new Error('kaputt'))).toBe('Error: kaputt');
    expect(I.fmtValue('x'.repeat(600)).length).toBe(502);
    let list: I.ConsoleEntry[] = [];
    for (let i = 0; i < 305; i++) list = I.pushEntry(list, i % 2 ? 'warn' : 'error', [`m${i}`], i);
    expect(list).toHaveLength(300);
    expect(list[0].text).toBe('m5');
    expect(I.consoleCounts(list)).toEqual({ errors: 150, warnings: 150 });
  });
});

describe('V210 F-200 Untersuchen – Einstellung je Portal', () => {
  it('Ansicht und Breite werden geprüft gespeichert', () => {
    expect(parseDevView({ inspect: 'styles', inspectW: 0.55 })).toEqual({ inspect: 'styles', inspectW: 0.55 });
    expect(parseDevView({ inspect: 'quatsch', inspectW: 0.4 })).toBeUndefined();
    expect(parseDevView({ inspect: 'console', inspectW: 2 })).toEqual({ inspect: 'console', inspectW: 0.7 });
    expect(I.clampInspectW('x')).toBe(0.4);
  });
  it('setDevView öffnet und schließt (null), Breite bleibt', () => {
    let ws = W.defaultWorkspace();
    const id = ws.panels[0].id;
    ws = W.toggleDevPanel(ws, id);
    ws = W.setDevView(ws, id, { inspect: 'elements', inspectW: 0.5 });
    expect(ws.panels[0].devView).toEqual({ inspect: 'elements', inspectW: 0.5 });
    ws = W.setDevView(ws, id, { inspect: null });
    expect(ws.panels[0].devView).toEqual({ inspectW: 0.5 });
  });
  it('große Bildschirme zur Wahl (27", 4K, 49")', () => {
    expect(devDeviceOf('wqhd')?.w).toBe(2560);
    expect(devDeviceOf('uhd')?.w).toBe(3840);
    expect(devDeviceOf('ultrawide')).toMatchObject({ w: 5120, h: 1440 });
  });
});

import * as NT from './noteTree';
describe('V210 Pad als Main Stage', () => {
  it('Pad rückt links auf 60 %, die anderen bleiben rechts; erkannt als Stage', () => {
    const tree = { dir: 'col' as const, children: [{ id: 'a' }, { dir: 'row' as const, children: [{ id: 'b' }, { id: 'c' }], sizes: [0.5, 0.5] }], sizes: [0.5, 0.5] };
    const t = NT.padOnStage(tree, 'c');
    expect(NT.isPadStage(t, 'c')).toBe(true);
    expect(NT.isPadStage(t, 'a')).toBe(false);
    expect(NT.isPadStage(tree, 'c')).toBe(false);
    expect((t as { sizes: number[] }).sizes).toEqual([0.6, 0.4]);
    expect(NT.padOnStage(null, 'x')).toEqual({ id: 'x' });
  });
});
