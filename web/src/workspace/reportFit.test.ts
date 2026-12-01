// V248 (Enrico 01.12. 20:35/20:45/20:54): Projektbericht ohne Handarbeit lesbar – Spaltenbreiten, Teiltabellen,
// MTA- und Earned-Value-Achsen auf die Daten, PSP gleichmäßig geteilt mit Hinweis auf die anderen Teile
import { describe, expect, it } from 'vitest';
import { evClip, fitTable, HEAD_REPEAT, KEEP_SCRIPT, mtaClip, mtaLabelIdx, reportHtml, TABLE_BOX } from './gpmReport';
import { pspSheetPages } from './gpmFigures';
import { addSampleProject, SAMPLE_PROJECT } from './sampleProject';
import * as W from './workspace';

const RISK_HEAD = ['Code', 'Chance', 'Bezeichnung', 'Ursache', 'Ereignis', 'Auswirkung', 'EW (%)', 'Tragweite (€)', 'Risikowert (€)', 'W (1–5)', 'A (1–5)', 'Strategie', 'Maßnahmen', 'Wert nach Maßnahme (€)', 'Risikoeigner', 'Zustand'];
const RISK_ROW = ['CG-R-3', 'nein', 'Höhere Kosten durch versteckte Mängel', 'Versteckte Mängel an der Bausubstanz (Werkstatt aus den 60er Jahren) und unbekannte Anforderungen', 'Mehrkosten beim Umbau', 'Kostenziele werden nicht erreicht, das Gesamtbudget wird überschritten. Tragweite ca. 10.000 €.', '50 %', '10.000 €', '5.000 €', '3', '2', 'vermindern', 'Präventiv (vermindern, 500 €, beschlossen): frühe gemeinsame Begehung der Immobilie mit allen benötigten Gewerken.', '1.000 €', 'Enrico', 'eingetreten'];

describe('Tabellen im Bericht (F-266, V248)', () => {
  it('schmale Tabelle bleibt eine Tabelle, Breiten zusammen 100 %', () => {
    const f = fitTable(['Code', 'Titel', 'Ende'], [['A-1', 'Ein langer Titel mit vielen Wörtern', '01.12.2026']]);
    expect(f.groups.length).toBe(1);
    expect(Math.round(f.widths[0].reduce((a, b) => a + b, 0))).toBe(100);
  });
  it('16 Spalten (Chancen und Risiken) werden geteilt, Kennspalten in jedem Teil, keine Spalte schmaler als ihr Kopfwort', () => {
    const f = fitTable(RISK_HEAD, [RISK_ROW], TABLE_BOX.wide, [0, 2]);
    expect(f.groups.length).toBeGreaterThan(1);
    for (const g of f.groups) { expect(g.includes(0)).toBe(true); expect(g.includes(2)).toBe(true); }
    const all = new Set(f.groups.flat());
    expect(all.size).toBe(RISK_HEAD.length);
    // „Chance“ (6 Zeichen, fett 7,5 pt) braucht mindestens rund 34 pt = 6,7 % von 504 pt
    const gi = f.groups.findIndex((g) => g.includes(1));
    expect(f.widths[gi][f.groups[gi].indexOf(1)]).toBeGreaterThan(6.5);
  });
  it('Tabellenkopf wird auf Folgeseiten wiederholt, Sicherheitsnetz misst im Browser nach', () => {
    expect(HEAD_REPEAT).toContain('registerHandlers');
    expect(KEEP_SCRIPT).toContain('function esFit');
    expect(() => new Function(KEEP_SCRIPT)).not.toThrow();
  });
});

describe('Achsen auf die Daten (V248)', () => {
  const rows = [{ id: 'a', series: ['2021-01-10', '2021-01-12', '2021-01-12'], done: true }, { id: 'b', series: ['2021-03-01', '2021-03-05', '2021-03-05'], done: true }];
  const m = { points: [{ day: '2020-12-01', label: 'Basisplan' }, { day: '2021-02-01', label: '01.02.' }, { day: '2026-12-01', label: 'heute' }], rows } as never;
  it('MTA: „heute“ nach dem Ende eines abgeschlossenen Projekts fällt aus der Grafik', () => {
    const c = mtaClip(m);
    expect(c.points.map((p) => p.label)).toEqual(['Basisplan', '01.02.']);
    expect(c.rows[0].series.length).toBe(2);
  });
  it('MTA: läuft das Projekt noch, bleibt „heute“', () => {
    const open = { ...(m as object), rows: rows.map((r) => ({ ...r, done: false })) } as never;
    expect(mtaClip(open)).toBe(open);
  });
  it('MTA: Beschriftungen ohne Überlappung, erster und letzter immer', () => {
    const s = mtaLabelIdx([0, 10, 20, 30, 200].map((x) => ({ x, w: 30 })));
    expect(s.has(0)).toBe(true);
    expect(s.has(4)).toBe(true);
    expect(s.has(1)).toBe(false);
  });
  it('Earned Value: Stichtag nach Projektende wird beim Projektende gezeichnet', () => {
    const c = { day: '2026-12-01', end: '2021-06-30', pv: [{ day: '2021-06-30', v: 10 }], points: [{ day: '2021-05-01', ev: 5, ac: 5 }, { day: '2026-12-01', ev: 10, ac: 11 }], bac: 10, eac: 11 } as never;
    expect(evClip(c).points[1].day).toBe('2021-06-30');
  });
});

describe('PSP auf mehreren Seiten (V248)', () => {
  it('gleichmäßig geteilt, jeder Teil nennt die anderen', () => {
    const ws = addSampleProject(W.defaultWorkspace(), Date.parse('2026-12-01T18:00:00Z'));
    const pages = pspSheetPages(ws, SAMPLE_PROJECT, { perPage: 5, maxItems: 13 });
    expect(pages.length).toBe(2);
    expect(pages[0]).toContain('Teil 2: CG-1.4 bis CG-1.6');
    expect(pages[1]).toContain('Teil 1: CG-1.1 bis CG-1.3');
  });
  it('Bericht ColorGentlemen: Chancen und Risiken als Teiltabellen mit Fortsetzung', () => {
    const ws = addSampleProject(W.defaultWorkspace(), Date.parse('2026-12-01T18:00:00Z'));
    const html = reportHtml(ws, SAMPLE_PROJECT, { day: '2026-12-01', paged: '/x.js' });
    expect(html).toContain('Fortsetzung der Tabelle (Teil 2 von 2)');
  });
});
