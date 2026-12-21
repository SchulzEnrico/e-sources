/**
 * A446 (Enrico 21.12. 14:59 „Das ist bei vielen Anzeigen so, oder so ähnlich“): Leiste „an welchen Tagen“ für Tagesziele, Gewohnheiten und
 * „So oft genommen“. Eine Spalte ist ein Tag, bei längerer Zeit eine Woche oder ein Monat (wie `viewCols`). Gezählt wird erst ab dem ersten
 * Tag mit ES-zen: „2 von 30 Tagen“ nach vier Tagen klang nach 28 verfehlten Tagen.
 */
import * as D from './data';
import { type Col, colsOf, unitOfCols, viewCols } from './stats';

/** Erster Tag mit einem Eintrag, Medikamente mitgezählt; '' = noch keiner */
export function firstDay(p: D.Profile): string {
  const meds = [...(p.meds?.once ?? []), ...(p.meds?.takes ?? [])].filter((x) => !x.gone).map((x) => x.day);
  return [D.usedDays(p).at(-1) ?? '', ...meds].filter(Boolean).reduce((a, b) => (!a || b < a ? b : a), '');
}
/** Tage des Zeitraums, die zählen */
export const countDays = (days: string[], first: string): string[] => (first ? days.filter((d) => d >= first) : []);

export interface Cell { col: Col; /** 0 bis 1: am Tag der Anteil, sonst Tage mit Treffer durch Tage, die zählen */ part: number; n: number; of: number }
export interface Strip { cells: Cell[]; unit: 'Tag' | 'Woche' | 'Monat' }
/** `parts` je Tag des Zeitraums (1 = getroffen), `skip` = Tage, die nicht zählen (Pause) */
export function stripOf(days: string[], parts: readonly number[], first: string, skip: (i: number) => boolean = () => false): Strip {
  const cols = first && days.some((d) => d >= first) ? viewCols(days, [days.map((d) => (d >= first ? 1 : null))]) : colsOf(days);
  const unit = unitOfCols(cols);
  return { unit, cells: cols.map((col) => {
    if (unit === 'Tag') { const v = parts[col.at[0]!] ?? 0; return { col, part: v, n: v >= 1 ? 1 : 0, of: 1 }; }
    const l = col.at.filter((i) => !!first && days[i]! >= first && !skip(i)); const n = l.filter((i) => (parts[i] ?? 0) >= 1).length;
    return { col, part: l.length ? n / l.length : 0, n, of: l.length };
  }) };
}
export const ofDays = (n: number, of: number): string => `${n} von ${of} ${of === 1 ? 'Tag' : 'Tagen'}`;
/**
 * „3 von 7 Tagen · 11 von 30 · 120 von 365“ – Rückblick ab `day`, nie länger als ES-zen benutzt wird. `span` = Länge des gewählten Zeitraums,
 * zählt nur dazu, wenn er länger als 30 Tage ist.
 */
export function oftenText(has: ReadonlySet<string>, day: string, first: string, span: number): string {
  if (!first || first > day) return '';
  const since = Math.round((D.dayDate(day).getTime() - D.dayDate(first).getTime()) / 864e5) + 1;
  const l = [...new Set([7, 30, ...(span > 30 ? [span] : [])].map((n) => Math.min(n, since)))];
  return l.map((n, i) => { const from = D.addDays(day, 1 - n); const k = [...has].filter((d) => d >= from && d <= day).length; return i ? `${k} von ${n}` : ofDays(k, n); }).join(' · ');
}
