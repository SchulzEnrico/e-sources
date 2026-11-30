import { describe, expect, it } from 'vitest';
import * as F from './formula';
import type { FCell } from './formula';
import { libraryFunctions } from './excelExtra';

/** V204 (F-148 D3 erweitert): weitere Excel-Funktionen aus Formula.js. */
describe('V204 Excel-Funktionen aus der Bibliothek', () => {
  const v = (n: number | string | boolean | null) => ({ v: n });
  const calc = (cells: Record<string, FCell>, f: string) => F.recalc(['T'], () => ({ ...cells, Z99: { f } })).get('0!Z99');
  const cells = { A1: v(2), A2: v(4), A3: v(4), A4: v(4), A5: v(5), A6: v(5), A7: v(7), A8: v(9) };
  it('angemeldet; Datum/Zeit und Bezüge kommen nicht aus der Bibliothek', () => {
    const fns = libraryFunctions();
    expect(Object.keys(fns).length).toBeGreaterThan(300);
    expect(['TODAY', 'DATE', 'ROW', 'WORKDAY'].some((n) => n in fns)).toBe(false);
    expect(F.canCalc('STDEV(A1:A8)')).toBe(true);
    expect(F.canCalc('NORM.DIST(1,0,1,TRUE)')).toBe(true);
  });
  it('Statistik, Finanzen, Mathematik, Text', () => {
    expect(calc(cells, 'STDEVP(A1:A8)')).toBeCloseTo(2, 6);
    expect(calc(cells, 'STDEV(A1:A8)')).toBeCloseTo(2.13809, 4);
    expect(calc(cells, 'PMT(0.05/12,60,-10000)')).toBeCloseTo(188.71, 2);
    expect(calc({}, 'ROMAN(2026)')).toBe('MMXXVI');
    expect(calc({}, 'PROPER("hallo welt")')).toBe('Hallo Welt');
    expect(calc({}, 'LN(-1)')).toEqual({ err: '#NUM!' });
    expect(calc({}, 'TRUNC(-2.7)')).toBe(-2);
    // deutsch getippt
    expect(F.toFileFormula('RMZ(5%/12;60;-10000)')).toBe('PMT(5%/12,60,-10000)');
    expect(calc({ A1: v(1), A2: v(2), A3: v(9) }, F.toFileFormula('SCHIEFE(A1:A3)'))).toBeCloseTo(1.6301, 3);
  });
  it('eigene Funktionen gehen vor (SUMME rechnet selbst)', () => {
    expect(calc(cells, 'SUM(A1:A8)')).toBe(40);
    expect(calc(cells, 'VLOOKUP(4,A1:A8,1,FALSE)')).toBe(4);
  });
});
