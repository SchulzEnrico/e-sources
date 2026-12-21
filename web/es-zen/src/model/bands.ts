/**
 * A446: Viele Messungen. Ab `MANY` Punkten überdecken sie sich am iPhone (ein Jahr Blutdruck war ein einziger Streifen). Dann steht je Tag, Woche
 * oder Monat ein Balken vom niedrigsten bis zum höchsten Wert – weiter ohne Schnitt und ohne Bewertung (A389). In Ruhe und sonst bleiben getrennt.
 */
import * as D from './data';
import { type Col, unitOfCols, viewCols } from './stats';
import type { Curve, CurvePoint } from './vitalCurve';

export const MANY = 45;
/** Ab so vielen Punkten werden sie kleiner gezeichnet */
export const SMALL = 30;
export interface Span { lo: number; hi: number; n: number }
export interface BandRow { /** Wort vor dem Wert, z. B. „in Ruhe“ */ name: string; /** Umriss statt gefüllt */ open?: true; spans: (Span | null)[] }
export interface Bands { cols: Col[]; unit: 'Tag' | 'Woche' | 'Monat'; rows: BandRow[]; /** Messungen je Spalte */ count: number[]; /** Skalen: wie oft welcher Wert, je Spalte – Punkte statt Balken */ times?: Map<number, number>[] }

const dayList = (a: string, b: string): string[] => { const out: string[] = []; for (let d = a; d <= b; d = D.addDays(d, 1)) out.push(d); return out; };
export interface Item { day: string; row: number; v: number }
/** Werte je Spalte zusammenfassen; `items` in beliebiger Reihenfolge, `count` zählt nur Zeile-Werte aus `once` (Blutdruck hat zwei je Messung) */
export function bandsFrom(items: Item[], rows: Pick<BandRow, 'name' | 'open'>[], once: (row: number) => boolean = () => true): Bands | null {
  if (!items.length) return null;
  const seen = items.map((x) => x.day).sort(); const days = dayList(seen[0]!, seen.at(-1)!); const at = new Map(days.map((d, i) => [d, i]));
  const has = new Set(seen); const cols = viewCols(days, [days.map((d) => (has.has(d) ? 1 : null))]);
  const colOf = new Map<number, number>(); cols.forEach((c, k) => c.at.forEach((i) => colOf.set(i, k)));
  const spans = rows.map(() => cols.map((): Span | null => null)); const count = cols.map(() => 0);
  for (const x of items) {
    const k = colOf.get(at.get(x.day)!); if (k === undefined) continue; const s = spans[x.row]![k];
    spans[x.row]![k] = s ? { lo: Math.min(s.lo, x.v), hi: Math.max(s.hi, x.v), n: s.n + 1 } : { lo: x.v, hi: x.v, n: 1 };
    if (once(x.row)) count[k]!++;
  }
  return { cols, unit: unitOfCols(cols), rows: rows.map((r, i) => ({ ...r, spans: spans[i]! })), count };
}
/** Körperwerte: null, solange jede Messung ihren Punkt behalten kann. Energie und Fragebögen haben eigene Linien und bleiben Kurven. */
export function bandsOf(c: Curve): Bands | null {
  if (c.points.length <= MANY || c.kind === 'energie' || c.kind === 'mind') return null;
  if (c.kind === 'rr') return bandsFrom(c.points.flatMap((q) => [{ day: q.day, row: 0, v: q.v }, ...(q.v2 === undefined ? [] : [{ day: q.day, row: 1, v: q.v2 }])]), [{ name: 'oben' }, { name: 'unten', open: true }], (r) => r === 0);
  const calm = c.kind === 'zucker' ? 'nüchtern' : 'in Ruhe'; const mixed = !c.plain && c.points.some((q) => !q.rest) && c.points.some((q) => q.rest);
  const rows: Pick<BandRow, 'name' | 'open'>[] = mixed ? [{ name: calm }, { name: 'sonst', open: true }] : [{ name: c.plain ? '' : c.points[0]!.rest ? calm : '', ...(!c.plain && !c.points[0]!.rest ? { open: true as const } : {}) }];
  return bandsFrom(c.points.map((q: CurvePoint) => ({ day: q.day, row: mixed && !q.rest ? 1 : 0, v: q.v })), rows);
}
const num = (n: number) => n.toLocaleString('de-DE');
export const spanText = (s: Span): string => (s.lo === s.hi ? num(s.lo) : `${num(s.lo)} bis ${num(s.hi)}`);
/** Was neben der Grafik zur gewählten Spalte steht */
export function bandText(b: Bands, k: number, unit: string, one: string, many: string): string {
  const c = b.cols[k]; if (!c) return ''; const l = b.rows.flatMap((r) => { const s = r.spans[k]; return s ? [`${r.name ? `${r.name} ` : ''}${spanText(s)}`] : []; });
  return `${c.long}: ${l.length ? `${l.join(', ')}${unit ? ` ${unit}` : ''} (${b.count[k]} ${b.count[k] === 1 ? one : many})` : 'nichts eingetragen'}`;
}
export const IN_COL = { Tag: 'an dem Tag', Woche: 'in der Woche', Monat: 'im Monat' };
