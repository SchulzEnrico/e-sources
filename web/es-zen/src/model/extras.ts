/**
 * Weitere Nährwerte eines eigenen Produkts (Enrico 17.12. 05:49): Vitamine, Mineralstoffe, Spurenelemente und eigene Felder –
 * nur, wenn sie auf der Packung stehen. Getrennt von den acht üblichen Werten, weil sie meistens fehlen: Summen nennen
 * deshalb immer nur, was angegeben ist.
 */
import type { Val } from './units';

/** `val` je 100 g bzw. 100 ml */
export interface Extra { id: string; name: string; unit: string; val: Val }
export const EXTRA_UNITS = ['g', 'mg', 'µg'];
const g = (name: string, l: string): { name: string; items: { id: string; name: string; unit: string }[] } => ({ name, items: l.split('|').map((x) => { const [n, unit] = x.split('=') as [string, string]; return { id: n.toLowerCase().replace(/[^a-zäöüß0-9]+/g, '-'), name: n, unit }; }) });
/** Einheiten wie auf Packungen in der EU üblich */
export const EXTRA_GROUPS = [
  g('Vitamine', 'Vitamin A=µg|Vitamin D=µg|Vitamin E=mg|Vitamin K=µg|Vitamin C=mg|Vitamin B1 (Thiamin)=mg|Vitamin B2 (Riboflavin)=mg|Niacin=mg|Vitamin B6=mg|Folsäure=µg|Vitamin B12=µg|Biotin=µg|Pantothensäure=mg'),
  g('Mineralstoffe', 'Kalium=mg|Calcium=mg|Magnesium=mg|Phosphor=mg|Natrium=mg|Chlorid=mg'),
  g('Spurenelemente', 'Eisen=mg|Zink=mg|Jod=µg|Selen=µg|Kupfer=mg|Mangan=mg|Chrom=µg|Molybdän=µg|Fluorid=mg'),
  g('Fette und anderes', 'einfach ungesättigte Fettsäuren=g|mehrfach ungesättigte Fettsäuren=g|Omega-3-Fettsäuren=g|mehrwertige Alkohole=g|Stärke=g|Koffein=mg'),
];
export const ownExtra = (name: string, unit: string): Omit<Extra, 'val'> => { const n = name.trim(); const known = EXTRA_GROUPS.flatMap((x) => x.items).find((x) => x.name.toLowerCase() === n.toLowerCase() && x.unit === unit); return known ?? { id: `eigen:${n.toLowerCase()}:${unit}`, name: n, unit }; };
export const cleanExtra = (x: unknown): Extra[] | undefined => {
  const l = (Array.isArray(x) ? x : []).filter((e): e is Extra => !!e && typeof e.id === 'string' && typeof e.name === 'string' && EXTRA_UNITS.includes(e.unit) && Number.isFinite(e.val?.v) && e.val.v >= 0);
  return l.length ? l : undefined;
};

/** `n` = wie viele Einträge diesen Wert angeben */
export interface ExtraSum { id: string; name: string; unit: string; v: number; n: number }
/** Summe für einen Eintrag; „unter“-Werte zählen als 0 */
export function sumExtras(parts: { extra?: Extra[]; grams: number | null }[]): ExtraSum[] {
  const m = new Map<string, ExtraSum>();
  for (const p of parts) if (p.grams != null) for (const e of p.extra ?? []) { const o = m.get(e.id) ?? { id: e.id, name: e.name, unit: e.unit, v: 0, n: 1 }; o.v += ((e.val.lt ? 0 : e.val.v) * p.grams) / 100; m.set(e.id, o); }
  return inOrder([...m.values()]);
}
export function addExtras(lists: ExtraSum[][]): ExtraSum[] {
  const m = new Map<string, ExtraSum>();
  for (const l of lists) for (const e of l) { const o = m.get(e.id); if (o) { o.v += e.v; o.n += e.n; } else m.set(e.id, { ...e }); }
  return inOrder([...m.values()]);
}
const ORDER = new Map(EXTRA_GROUPS.flatMap((x) => x.items).map((x, i) => [x.id, i]));
const inOrder = (l: ExtraSum[]) => l.sort((a, b) => (ORDER.get(a.id) ?? 999) - (ORDER.get(b.id) ?? 999) || a.name.localeCompare(b.name, 'de'));
/** Kleine Mengen brauchen mehr Stellen: 0,35 µg, 12,5 mg, 240 mg */
export const extraAmount = (e: Pick<ExtraSum, 'v' | 'unit'>): string => `${(e.v >= 100 ? Math.round(e.v) : e.v >= 10 ? Math.round(e.v * 10) / 10 : Math.round(e.v * 100) / 100).toLocaleString('de-DE')} ${e.unit}`;
