// A445 (Enrico 21.12. „Keine Silbentrennung“): Projektbericht und Grafiken teilen keine Wörter mehr
import { describe, expect, it } from 'vitest';
import { fitTable, KEEP_SCRIPT, reportHtml, TABLE_BOX } from './gpmReport';
import { pspSheetPages, wrap } from './gpmFigures';
import { addSampleProject, SAMPLE_PROJECT } from './sampleProject';
import { wordEm } from './textWidth';
import * as W from './workspace';
import { numWidth } from '../components/ProjectSheet';
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';

const ws = addSampleProject(W.defaultWorkspace(), Date.parse('2026-12-21T12:00:00Z'));
describe('Projektbericht ohne Silbentrennung (A445)', () => {
  const plain = reportHtml(ws, SAMPLE_PROJECT, { day: '2026-12-21', base: 'https://x.de/' });
  it('keine automatische Trennung, die Tabellen werden mit und ohne Paged.js nachgemessen', () => {
    expect(plain).not.toMatch(/hyphens:\s*auto/);
    expect(plain).toContain('hyphens: none');
    expect(plain).toContain('function esFit()');
    expect(KEEP_SCRIPT).toContain('function esFit()');
  });
  it('jede Spalte ist so breit wie ihr längstes Wort, auch über 12 Zeichen', () => {
    const word = 'Unbedenklichkeitsbescheinigung';
    const f = fitTable(['Nr.', 'Nachweis', 'Bemerkung'], [['1', word, 'ein langer Text mit vielen kurzen Wörtern, der gern umbrechen darf']]);
    expect((f.widths[0][1] / 100) * TABLE_BOX.normal.width).toBeGreaterThanOrEqual(wordEm(word) * (f.font ?? TABLE_BOX.normal.font));
  });
  it('vor dem Teilen wird die Schrift etwas kleiner, nie unter 7 pt', () => {
    const head = ['Verantwortlichkeit', 'Rahmenbedingungen', 'Genehmigungsstand', 'Abnahmebedingung', 'Prüfungsergebnis', 'Kostenschätzung'];
    const f = fitTable(head, [head], TABLE_BOX.normal);
    if (f.font) expect(f.font).toBeGreaterThanOrEqual(7);
    expect(f.groups.length).toBeLessThanOrEqual(2);
  });
  it('Zahl und Einheit bleiben zusammen, der QR-Code steht neben der Kapitelüberschrift', () => {
    expect(plain).toMatch(/>50\u00a0%</);
    expect(plain).toMatch(/<section id="f-charter"><a class="sheetqr"[\s\S]*?<\/a><h2 class="chap">/);
  });
});
describe('Kästen der Grafiken (A445)', () => {
  it('lange Wörter bleiben ganz, umbrochen wird am geschriebenen Bindestrich', () => {
    expect(wrap('Stakeholdermanagement', 18, 3, true)).toEqual(['Stakeholdermanagement']);
    expect(wrap('Projektmanagement-Handbuch', 18, 3, true)).toEqual(['Projektmanagement-', 'Handbuch']);
    const psp = pspSheetPages(ws, SAMPLE_PROJECT, { perPage: 5, maxItems: 13 }).join('');
    expect(psp).toContain('>Stakeholdermanagement</text>');
  });
});
describe('Felder auf dem Blatt (A445)', () => {
  it('Zahlenfelder sind so breit wie ihre Stellen, die Bezeichnungen im Steckbrief nie schmaler als ihr Wort', () => {
    expect(numWidth('40.290')).toBe('calc(6ch + 13px)');
    expect(numWidth('')).toBe('calc(4ch + 13px)');
    expect(readFileSync('src/App.css', 'utf8')).toMatch(/\.paper__grid--rows \{ table-layout: auto; \}/);
  });
});
describe('Verweise aus den QR-Codes (A445)', () => {
  const app = readFileSync('src/App.tsx', 'utf8');
  it('am iPhone öffnet das Blatt im Pad, sonst im Project Desk; über einen Verweis startet keine Tour von selbst', () => {
    expect(app).toMatch(/if \(phone\) return openWorkPad\(\{ tab: 'forms', project: l\.project/);
    expect(readFileSync('src/workspace/tour.ts', 'utf8')).toContain('!OPENED_BY_LINK && toursAuto()');
  });
  it('das Pad im Vollbild ist auch im Notes & Docs Desk sichtbar (die Regel darf die Ausnahmen nicht übertrumpfen)', () => {
    expect(readFileSync('src/App.css', 'utf8')).toContain('.area.is-notes > :where(:not(.padlayer):not(.desk-over)) { visibility: hidden; }');
  });
});
