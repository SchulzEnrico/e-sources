import { describe, expect, it } from 'vitest';
import { bookCalc, cellText, showValue } from './bookCalc';
import { setCached } from './docEdit';
import type { Workbook } from './xlsxRead';

/** V193 (F-148 D3, W25): Mappe mit Eingaben neu rechnen, Ergebnisse anzeigen und speichern. */
describe('V193 Mappe neu rechnen', () => {
  const wb = (): Workbook => ({
    text: '',
    macros: false,
    sheets: [
      {
        name: 'Angebot',
        rows: 5,
        cols: 3,
        merges: [],
        colW: {},
        cells: {
          A1: { v: '2', raw: 2, num: true },
          A2: { v: '3', raw: 3, num: true },
          A3: { v: '5,00 €', raw: 5, num: true, f: 'SUM(A1:A2)', fmt: '#,##0.00 "€"' },
          B1: { v: '42', raw: 42, num: true, f: 'FORECAST(A1,C:C,D:D)' },
          B2: { v: '43', raw: 43, num: true, f: 'B1+1' },
        },
      },
      { name: 'Summe', rows: 1, cols: 1, merges: [], colW: {}, cells: { A1: { v: '10', raw: 10, num: true, f: 'Angebot!A3*2' } } },
    ],
  });

  it('Formelzeile zeigt deutsch', () => {
    expect(cellText(wb().sheets[0].cells.A3)).toBe('=SUMME(A1:A2)');
    expect(cellText(wb().sheets[0].cells.A1)).toBe('2');
    expect(cellText(undefined)).toBe('');
  });

  it('Eingabe rechnet die Kette über Blätter nach; Unveränderte gehen nicht mit', () => {
    const r = bookCalc(wb(), { '0!A1': '7' });
    expect(r.values.get('0!A3')).toBe(10);
    expect(r.values.get('1!A1')).toBe(20);
    expect([...r.changed.keys()].sort()).toEqual(['0!A3', '1!A1']);
    expect(showValue(r.values.get('0!A3')!, wb().sheets[0].cells.A3)).toBe('10,00 €');
  });

  it('Unbekannte Funktion behält ihr gespeichertes Ergebnis, Abhängige rechnen damit', () => {
    const r = bookCalc(wb(), { '0!A2': '1' });
    expect(r.values.has('0!B1')).toBe(false);
    expect(r.values.get('0!B2')).toBe(43);
    expect(r.changed.has('0!B2')).toBe(false);
  });

  it('Deutsch getippte Formel rechnet; unbekannte getippte Formel wird gemerkt', () => {
    const r = bookCalc(wb(), { '0!C1': '=MITTELWERT(A1:A2)*2', '0!C2': '=PROGNOSE(A1;D:D;E:E)', '0!C3': '=WENN(A3>4;"ja";"nein")' });
    expect(r.values.get('0!C1')).toBe(5);
    expect(r.values.get('0!C3')).toBe('ja');
    expect(r.changed.get('0!C1')).toBe(5);
    expect([...r.unknown]).toEqual(['0!C2']);
    expect(showValue({ err: '#VALUE!' })).toBe('#WERT!');
    expect(showValue(true)).toBe('WAHR');
  });

  it('Blatt umbenannt: Bezüge mit neuem Namen rechnen', () => {
    const r = bookCalc(wb(), { '1!A2': '=Kalkulation!A1*3' }, { 0: 'Kalkulation' });
    expect(r.values.get('1!A2')).toBe(6);
  });

  it('Ergebnis in die Datei: nur <v> ersetzt, Formel und Stil bleiben', () => {
    const xml = '<worksheet><sheetData><row r="3"><c r="A3" s="4"><f t="shared" ref="A3:A5" si="0">SUM(A1:A2)</f><v>5</v></c></row></sheetData></worksheet>';
    expect(setCached(xml, 'A3', 10)).toBe('<worksheet><sheetData><row r="3"><c r="A3" s="4"><f t="shared" ref="A3:A5" si="0">SUM(A1:A2)</f><v>10</v></c></row></sheetData></worksheet>');
    expect(setCached(xml, 'A3', 'ja')).toContain('<c r="A3" s="4" t="str"><f');
    expect(setCached(xml, 'A3', { err: '#DIV/0!' })).toContain('t="e"><f t="shared" ref="A3:A5" si="0">SUM(A1:A2)</f><v>#DIV/0!</v>');
    expect(setCached(xml, 'B9', 1)).toBe(xml);
  });
});
