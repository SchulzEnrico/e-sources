// V247 (F-265): Kopf- und Fußzeile des Projektberichts – sechs Felder mit Platzhaltern, änderbar und entfernbar
import { describe, expect, it } from 'vitest';
import * as L from './layoutRules';
import { bandsCss, reportHtml } from './gpmReport';
import { addProject, editProject } from './projects';
import * as W from './workspace';
import * as Gp from './gpm';

const V = { Projektnummer: 'Z20-0173', Projekt: 'E-Sources', Vorlage: 'IPMA', Stand: '01.12.2026', Version: '3' };

describe('Kopf- und Fußzeile (F-265)', () => {
  it('Platzhalter: Werte, Zähler, Logo; leere Werte fallen samt Trennzeichen weg', () => {
    expect(L.bandText(L.fillBand(L.DEFAULT_BANDS.tl, V))).toBe('Z20-0173 · E-Sources');
    expect(L.bandText(L.fillBand(L.DEFAULT_BANDS.tl, { ...V, Projektnummer: '' }))).toBe('E-Sources');
    expect(L.bandText(L.fillBand('{Projekt} · {Auftraggeber}', V))).toBe('E-Sources');
    expect(L.bandText(L.fillBand(L.DEFAULT_BANDS.br, V), 2, 12)).toBe('Seite 2 von 12');
    expect(L.fillBand('{Logo}', V, false)).toEqual([]);
    expect(L.fillBand('{Logo}', V, true)).toEqual([{ logo: true }]);
    expect(L.bandText(L.fillBand('Vertraulich {Unbekannt}', V))).toBe('Vertraulich {Unbekannt}');
    expect(L.fillBand('', V)).toEqual([]);
  });
  it('gespeichert nur bei Abweichung; alte Schalter werden umgerechnet', () => {
    expect(L.sanitizeBands({ ...L.DEFAULT_BANDS })).toBeUndefined();
    const b = L.sanitizeBands({ tr: 'Vertraulich', br: '' })!;
    expect(b.tr).toBe('Vertraulich');
    expect(b.br).toBe('');
    expect(b.tl).toBe(L.DEFAULT_BANDS.tl);
    const old = { ...L.REPORT_LAYOUT, printNo: false, printPage: false };
    expect(L.bandsOf(old).bl).toBe('Projektbericht {Projekt} · Stand {Stand}');
    expect(L.bandsOf(old).br).toBe('');
  });
  it('Bericht: Felder in @page, leere Felder ohne Regel, Deckblatt ohne Kopf und Fuß', () => {
    const css = bandsCss({ ...L.DEFAULT_BANDS, tc: '', br: 'Seite {Seite}' }, V, false, false);
    expect(css).toContain('@top-left { content: "Z20-0173 · E-Sources"');
    expect(css).not.toContain('@top-center { content: "');
    expect(css).not.toContain('@top-right { content: "');
    expect(css).toContain('@bottom-right { content: "Seite " counter(page)');
    expect(css).toContain('@page :first');
    expect(bandsCss(L.DEFAULT_BANDS, V, true, true)).toContain('element(pagelogo)');
    expect(bandsCss(L.DEFAULT_BANDS, V, true, true)).not.toContain(':first');
    const made = addProject(W.defaultWorkspace(), 'Satz')!;
    let ws = editProject(made.ws, made.id, { charter: { no: 'Z20-0173' } });
    ws = Gp.editLayout(ws, made.id, { printBands: { ...L.DEFAULT_BANDS, tr: 'Vertraulich', bc: '' } });
    const html = reportHtml(ws, made.id, { day: '2026-12-01' });
    expect(html).toContain('"Vertraulich"');
    expect(html).not.toContain('Version 1"');
    expect(html).toContain('Projektbericht Z20-0173');
  });
});

describe('Bericht auf Papier (F-266, V247)', () => {
  it('Auslastung: mehr als 12 Arbeitspakete nach Teilaufgabe, höchstens 12 Stapel', async () => {
    const { loadGroups, LOAD_MAX } = await import('./gpmFigures');
    const ws = W.defaultWorkspace();
    const t = (code: string, h: number) => ({ id: code, code, title: code, hours: [h, 0], total: h });
    const few = [t('P.1.1', 1), t('P.1.2', 2)];
    expect(loadGroups(ws, 'x', few)).toHaveLength(2);
    const many = Array.from({ length: 30 }, (_, i) => t(`P.${(i % 3) + 1}.${i}`, 1));
    const g = loadGroups(ws, 'x', many);
    expect(g.map((x) => x.code)).toEqual(['P.1', 'P.2', 'P.3']);
    expect(g[0].total).toBe(10);
    const wide = Array.from({ length: 40 }, (_, i) => t(`P.${i + 1}.1`, i + 1));
    const w = loadGroups(ws, 'x', wide);
    expect(w).toHaveLength(LOAD_MAX);
    expect(w[w.length - 1].code).toBe('übrige');
    expect(w.reduce((s, x) => s + x.total, 0)).toBe(wide.reduce((s, x) => s + x.total, 0));
  });
  it('Seiten-Vorlauf und leere Seiten: im Bericht mit Paged.js, Ergänzungen als ein Block', () => {
    const made = addProject(W.defaultWorkspace(), 'Satz')!;
    const ws = editProject(made.ws, made.id, { charter: { no: 'Z1', businessCase: 'Warum' } });
    const html = reportHtml(ws, made.id, { day: '2026-12-01', paged: '/p.js' });
    expect(html).toContain('function esKeep()');
    expect(html).toContain('esDropBlank();');
    expect(html).toContain('.pg-break { break-before: page; }');
    expect(reportHtml(ws, made.id, { day: '2026-12-01' })).not.toContain('esKeep');
  });
});
