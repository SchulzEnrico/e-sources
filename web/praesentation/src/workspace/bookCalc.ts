/**
 * V193 (F-148 D3, W25): Excel-Mappe mit den noch nicht gespeicherten Eingaben neu rechnen.
 * - Formeln, die hier gerechnet werden können (`canCalc`), rechnen neu; andere (z. B. PROGNOSE) behalten ihr in der
 *   Datei gespeichertes Ergebnis – Excel rechnet sie beim Öffnen (W25, `fullCalcOnLoad`).
 * - `changed`: alles, was beim Speichern als Ergebnis in die Datei geht (geänderte Formelzellen und Formeln, deren
 *   Ergebnis sich durch die Eingaben ändert).
 * Reine Funktionen (mit Test).
 */
import { parseInput } from './docEdit';
import { type FCell, type FVal, canCalc, errDe, isErr, recalc, toDeFormula, toFileFormula } from './formula';
import { type Workbook, type XCell, formatNumber } from './xlsxRead';

/** Text einer Zelle für die Formelzeile: Formel deutsch („=SUMME(A1;A2)“), sonst der angezeigte Wert. */
export const cellText = (c?: XCell): string => (c?.f ? `=${toDeFormula(c.f)}` : (c?.v ?? ''));

/** Gespeicherter Wert einer Zelle. */
function stored(c: XCell): FVal {
  if (c.err) return { err: c.v };
  if (c.raw !== undefined) return c.raw;
  return c.v === '' ? null : c.v;
}

/** Eingabe → Zelle fürs Rechnen (`null` = leer). */
function inputCell(input: string): FCell | null {
  const v = parseInput(input);
  switch (v.k) {
    case 'empty':
      return null;
    case 'num':
      return { v: v.v };
    case 'bool':
      return { v: v.v };
    case 'text':
      return { v: v.t };
    case 'formula':
      return { f: toFileFormula(v.f) };
  }
}

const same = (a: FVal, b: FVal): boolean => {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  if (isErr(a) || isErr(b)) return isErr(a) && isErr(b) && a.err === b.err;
  return a === b;
};

export interface BookCalc {
  /** Ergebnis jeder gerechneten Formelzelle, Schlüssel „si!B4“ */
  values: Map<string, FVal>;
  /** davon: was sich gegenüber der Datei ändert bzw. neu eingegeben ist – geht beim Speichern mit */
  changed: Map<string, FVal>;
  /** eingegebene Formeln, die hier nicht gerechnet werden (Excel rechnet sie beim Öffnen) */
  unknown: Set<string>;
}

/** Rechnet die Mappe mit den Eingaben `pending` („si!B4“ → getippter Text). */
export function bookCalc(wb: Workbook, pending: Record<string, string>, names: Record<number, string> = {}): BookCalc {
  const unknown = new Set<string>();
  const edited = new Set<string>();
  const sheetNames = wb.sheets.map((s, i) => names[i] ?? s.name);
  const cellsOf = (si: number): Record<string, FCell> => {
    const s = wb.sheets[si];
    const out: Record<string, FCell> = {};
    for (const [a, c] of Object.entries(s.cells)) out[a] = c.f && canCalc(c.f) ? { f: c.f } : { v: stored(c) };
    for (const [k, input] of Object.entries(pending)) {
      const [i, a] = k.split('!');
      if (+i !== si) continue;
      edited.add(k);
      const c = inputCell(input);
      if (!c) delete out[a];
      else if ('f' in c && !canCalc(c.f)) (unknown.add(k), (out[a] = { v: null }));
      else out[a] = c;
    }
    return out;
  };
  const all = recalc(sheetNames, cellsOf, { fmt: (v, code) => formatNumber(v, code, wb.d1904) });
  const values = new Map<string, FVal>();
  const changed = new Map<string, FVal>();
  for (const [k, v] of all) {
    values.set(k, v);
    const [i, a] = k.split('!');
    const orig = wb.sheets[+i]?.cells[a];
    if (edited.has(k) || !orig || !same(stored(orig), v)) changed.set(k, v);
  }
  return { values, changed, unknown };
}

/** Wert zum Anzeigen – im Zahlenformat der Zelle (Datum, €, %, Nachkommastellen). */
export function showValue(v: FVal, cell?: XCell, d1904 = false): string {
  if (v === null) return '';
  if (isErr(v)) return errDe(v.err);
  if (typeof v === 'boolean') return v ? 'WAHR' : 'FALSCH';
  if (typeof v === 'number') return formatNumber(v, cell?.fmt ?? 'General', d1904);
  return v;
}
