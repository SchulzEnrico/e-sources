/**
 * V204 (F-148 D3 erweitert, Enrico 30.11., 07:35): Excel-Funktionen aus der Bibliothek Formula.js (MIT-Lizenz) –
 * für alles, was `formula.ts` nicht selbst rechnet. Eigene Funktionen gehen immer vor (deutsche Schreibweise, Bezüge,
 * Datum als Excel-Seriennummer). Nicht übernommen werden Funktionen mit Datum oder Zeit als Argument bzw. Ergebnis
 * (Formula.js rechnet dort mit JS-Datumswerten und verschiebt Tage) und solche, die Bezüge selbst brauchen (ZEILE, SPALTE).
 * Wird beim Laden angemeldet (Import mit Nebenwirkung in DocView).
 */
import * as FJ from '@formulajs/formulajs';
import { type ExtraFn, registerFunctions } from './formula';

/** Nicht aus der Bibliothek: Datum/Zeit, Bezüge, Zufall bleibt erlaubt. */
const SKIP = new Set([
  'DATE', 'DATEVALUE', 'EDATE', 'EOMONTH', 'NOW', 'TODAY', 'TIME', 'TIMEVALUE', 'YEAR', 'MONTH', 'DAY', 'WEEKDAY', 'WEEKNUM',
  'ISOWEEKNUM', 'HOUR', 'MINUTE', 'SECOND', 'WORKDAY', 'WORKDAYINTL', 'NETWORKDAYS', 'NETWORKDAYSINTL', 'DAYS', 'DAYS360',
  'YEARFRAC', 'DATEDIF', 'XNPV', 'XIRR', 'COUPDAYS', 'ACCRINT', 'DISC', 'PRICEDISC', 'TBILLEQ', 'TBILLPRICE', 'TBILLYIELD',
  'ROW', 'COLUMN', 'ERROR',
]);

/** Alle Funktionen der Bibliothek, flach mit Punkt-Namen (NORM.DIST), alte Namen (STDEV) auf die neuen. */
export function libraryFunctions(): Record<string, ExtraFn> {
  const out: Record<string, ExtraFn> = {};
  const lib = FJ as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(lib)) {
    if (SKIP.has(k)) continue;
    if (typeof v === 'function') out[k] = v as ExtraFn;
    else if (v && typeof v === 'object')
      for (const [s, f] of Object.entries(v as Record<string, unknown>)) if (typeof f === 'function') out[`${k}.${s}`] = f as ExtraFn;
  }
  // alte Excel-Namen, die die Bibliothek nur mit Punkt kennt
  const alias: Record<string, string> = { STDEV: 'STDEV.S', VAR: 'VAR.S', MODE: 'MODE.SNGL', RANK: 'RANK.EQ', PERCENTILE: 'PERCENTILE.INC', QUARTILE: 'QUARTILE.INC', CONFIDENCE: 'CONFIDENCE.NORM' };
  for (const [old, now] of Object.entries(alias)) if (!out[old] && out[now]) out[old] = out[now];
  return out;
}

registerFunctions(libraryFunctions());
