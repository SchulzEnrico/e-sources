import { describe, expect, it } from 'vitest';
import * as F from './formula';
import type { FCell } from './formula';

/** V193 (F-148 D3, W25): Formeln übersetzen und neu rechnen. */
describe('V193 Formeln deutsch ↔︎ Datei', () => {
  it('Funktionsnamen, Trenner, Dezimalkomma, WAHR/FALSCH', () => {
    expect(F.toFileFormula('SUMME(A1:A3;2,5)')).toBe('SUM(A1:A3,2.5)');
    expect(F.toFileFormula('wenn(B2>=1000;"groß; teuer";FALSCH)')).toBe('IF(B2>=1000,"groß; teuer",FALSE)');
    expect(F.toFileFormula("RUNDEN('Blatt 2'!C4*19%;2)")).toBe("ROUND('Blatt 2'!C4*19%,2)");
    expect(F.toDeFormula('AVERAGE(Tabelle1!$B$2:B9,0.5)')).toBe('MITTELWERT(Tabelle1!$B$2:B9;0,5)');
    expect(F.toDeFormula('IFERROR(A1/B1,TRUE)')).toBe('WENNFEHLER(A1/B1;WAHR)');
    // Unbekanntes bleibt stehen, Text in Anführungszeichen unverändert
    expect(F.toFileFormula('SVERWEIS(A1;B:C;2;0)')).toBe('SVERWEIS(A1,B:C,2,0)');
    expect(F.toDeFormula('"1.5"&A1')).toBe('"1.5"&A1');
  });
  it('hin und zurück ergibt dasselbe', () => {
    for (const de of ['SUMME(A1:B2)*2', 'WENN(UND(A1>0;B1<>"");A1/B1;0)', 'ANZAHL2(A:A)-1', "MAX('Q1 2026'!D2:D40)"]) expect(F.toDeFormula(F.toFileFormula(de))).toBe(de);
  });
});

describe('V193 Formeln rechnen', () => {
  const book = (sheets: Record<string, FCell>[], names = sheets.map((_, i) => `Tabelle${i + 1}`)) => F.recalc(names, (i) => sheets[i]);
  const v = (n: number | string | boolean | null) => ({ v: n });

  it('Grundrechenarten, Vorrang, Prozent, Potenz, Text verbinden', () => {
    const r = book([{ A1: v(10), A2: v(4), B1: { f: 'A1+A2*2' }, B2: { f: '(A1+A2)/2' }, B3: { f: '-2^2' }, B4: { f: 'A1*19%' }, B5: { f: '"Summe: "&A1/4' }, B6: { f: 'A1/0' } }]);
    expect(r.get('0!B1')).toBe(18);
    expect(r.get('0!B2')).toBe(7);
    expect(r.get('0!B3')).toBe(4);
    expect(Math.abs((r.get('0!B4') as number) - 1.9) < 1e-12).toBe(true);
    expect(r.get('0!B5')).toBe('Summe: 2,5');
    expect(r.get('0!B6')).toEqual({ err: '#DIV/0!' });
  });

  it('SUMME, MITTELWERT, MIN, MAX, ANZAHL, ANZAHL2 über Bereiche (Text zählt nicht mit)', () => {
    const s = { A1: v(1), A2: v(2), A3: v('x'), A4: v(3), A5: v(true) };
    const r = book([{ ...s, C1: { f: 'SUM(A1:A5)' }, C2: { f: 'AVERAGE(A1:A5)' }, C3: { f: 'MIN(A1:A5)' }, C4: { f: 'MAX(A:A)' }, C5: { f: 'COUNT(A1:A5)' }, C6: { f: 'COUNTA(A1:A6)' }, C7: { f: 'SUM(A1,TRUE,"2")' }, C8: { f: 'AVERAGE(D1:D3)' } }]);
    expect([r.get('0!C1'), r.get('0!C2'), r.get('0!C3'), r.get('0!C4'), r.get('0!C5'), r.get('0!C6'), r.get('0!C7')]).toEqual([6, 2, 1, 3, 3, 5, 4]);
    expect(r.get('0!C8')).toEqual({ err: '#DIV/0!' });
  });

  it('WENN, UND, ODER, NICHT, WENNFEHLER, Vergleich ohne Groß/klein', () => {
    const r = book([{ A1: v(1200), A2: v('ja'), B1: { f: 'IF(A1>=1000,"groß","klein")' }, B2: { f: 'IF(AND(A1>0,A2="JA"),1,0)' }, B3: { f: 'OR(A1<0,NOT(A2="nein"))' }, B4: { f: 'IFERROR(A1/0,"–")' }, B5: { f: 'IF(A1<0,1)' } }]);
    expect([r.get('0!B1'), r.get('0!B2'), r.get('0!B3'), r.get('0!B4'), r.get('0!B5')]).toEqual(['groß', 1, true, '–', false]);
  });

  it('RUNDEN wie Excel (halbe Stellen von null weg), AUFRUNDEN, ABRUNDEN', () => {
    const r = book([{ A1: v(2.675), A2: v(-2.5), B1: { f: 'ROUND(A1,2)' }, B2: { f: 'ROUND(A2,0)' }, B3: { f: 'ROUNDUP(1.21,1)' }, B4: { f: 'ROUNDDOWN(-1.29,1)' }, B5: { f: 'ROUND(1234.5,-2)' } }]);
    expect([r.get('0!B1'), r.get('0!B2'), r.get('0!B3'), r.get('0!B4'), r.get('0!B5')]).toEqual([2.68, -3, 1.3, -1.2, 1200]);
  });

  it('Ketten, andere Blätter, Zirkelbezug, unbekannte Funktion, falscher Blattname', () => {
    const r = book(
      [
        { A1: v(5), A2: { f: 'A1*2' }, A3: { f: 'A2+1' }, Z1: { f: 'Z2' }, Z2: { f: 'Z1' }, X1: { f: 'VLOOKUP(A1,B:C,2,0)' }, X2: { f: 'Nirgends!A1' } },
        { B1: { f: "'Mein Blatt'!A3*10" }, B2: { f: "SUM('mein blatt'!A1:A3)" } },
      ],
      ['Mein Blatt', 'Auswertung'],
    );
    expect(r.get('0!A3')).toBe(11);
    expect(r.get('1!B1')).toBe(110);
    expect(r.get('1!B2')).toBe(26);
    expect(r.get('0!Z1')).toEqual({ err: '#ZIRKEL!' });
    expect(r.get('0!X1')).toEqual({ err: '#NAME?' });
    expect(r.get('0!X2')).toEqual({ err: '#REF!' });
    expect(F.canCalc('SUM(A1:A3)*2')).toBe(true);
    expect(F.canCalc('VLOOKUP(A1,B:C,2,0)')).toBe(false);
    expect(F.canCalc('SUM(A1')).toBe(false);
  });

  it('Text-Zahlen und leere Zellen in Rechnungen', () => {
    const r = book([{ A1: v('12,5'), B1: { f: 'A1*2' }, B2: { f: 'C9+1' }, B3: { f: 'A9="")' }, B4: { f: '"a"+1' } }]);
    expect(r.get('0!B1')).toBe(25);
    expect(r.get('0!B2')).toBe(1);
    expect(r.get('0!B3')).toEqual({ err: '#NAME?' });
    expect(r.get('0!B4')).toEqual({ err: '#VALUE!' });
    expect(F.numText(0.1 + 0.2)).toBe('0,3');
    expect(F.errDe('#VALUE!')).toBe('#WERT!');
  });

  it('Gemeinsame Formeln: relative Bezüge verschieben, $ bleibt', () => {
    expect(F.shiftFormula('A1*$B$1+SUM(C1:C3)', 2, 1)).toBe('B3*$B$1+SUM(D3:D5)');
    expect(F.shiftFormula("'Blatt 2'!A$1+$A2", 1, 1)).toBe("'Blatt 2'!B$1+$A3");
    expect(F.shiftFormula('A1', -1, 0)).toBe('#REF!');
  });
});
