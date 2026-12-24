/** A353 (F-282): Einheiten, Scrollrad-Werte und Zahlen im deutschen Format – reine Logik ohne Browser. */
export type Cat = 'essen' | 'trinken' | 'bewegung' | 'befinden';
export const CATS: { id: Cat; name: string }[] = [
  { id: 'essen', name: 'Essen' },
  { id: 'trinken', name: 'Trinken' },
  { id: 'bewegung', name: 'Bewegung' },
  { id: 'befinden', name: 'Befinden' },
];

export const range = (from: number, to: number, step: number): number[] => {
  const out: number[] = [];
  for (let i = 0; from + i * step <= to + 1e-9; i++) out.push(+(from + i * step).toFixed(3));
  return out;
};
const GRAMS = [...range(5, 100, 5), ...range(110, 300, 10), ...range(325, 1000, 25)];
const ML = [...range(50, 300, 50), 330, ...range(350, 1500, 50)];

export interface Unit { one: string; many: string; values: number[]; start: number }
/** Kürzel wie im Prototyp „Mein Tag“, damit dessen Einträge 1 : 1 passen (Stufe 5) */
export const UNITS: Record<string, Unit> = {
  st: { one: 'Stück', many: 'Stück', values: range(0.5, 20, 0.5), start: 1 },
  sch: { one: 'Scheibe', many: 'Scheiben', values: range(0.5, 10, 0.5), start: 1 },
  lo: { one: 'Löffel', many: 'Löffel', values: range(0.5, 15, 0.5), start: 1 },
  hv: { one: 'Handvoll', many: 'Handvoll', values: range(0.5, 6, 0.5), start: 1 },
  por: { one: 'Portion', many: 'Portionen', values: range(0.25, 5, 0.25), start: 1 },
  be: { one: 'Becher', many: 'Becher', values: range(0.25, 4, 0.25), start: 1 },
  te: { one: 'Teller', many: 'Teller', values: range(0.25, 4, 0.25), start: 1 },
  gl: { one: 'Glas', many: 'Gläser', values: range(0.25, 10, 0.25), start: 1 },
  ta: { one: 'Tasse', many: 'Tassen', values: range(0.25, 10, 0.25), start: 1 },
  dr: { one: 'Drink', many: 'Drinks', values: range(0.25, 4, 0.25), start: 1 },
  fl: { one: 'Flasche', many: 'Flaschen', values: range(0.25, 4, 0.25), start: 1 },
  do: { one: 'Dose', many: 'Dosen', values: range(0.25, 4, 0.25), start: 1 },
  /** A378 (Enrico 18.12. 13:39): Tetrapak, Karton, Beutel – „Packung“ für Getränke und Essen */
  pk: { one: 'Packung', many: 'Packungen', values: range(0.25, 4, 0.25), start: 1 },
  /** A420: Küchenmaße für Rezepte – in Gramm nur über ein Richtgewicht mit Quelle (model/richt.ts) oder selbst gewogen */
  el: { one: 'EL', many: 'EL', values: range(0.5, 20, 0.5), start: 1 },
  tl: { one: 'TL', many: 'TL', values: range(0.5, 20, 0.5), start: 1 },
  pr: { one: 'Prise', many: 'Prisen', values: range(1, 10, 1), start: 1 },
  g: { one: 'g', many: 'g', values: GRAMS, start: 100 },
  ml: { one: 'ml', many: 'ml', values: ML, start: 200 },
  km: { one: 'km', many: 'km', values: [...range(0.1, 2, 0.1), ...range(2.25, 10, 0.25), ...range(10.5, 60, 0.5)], start: 1 },
  min: { one: 'Minute', many: 'Minuten', values: [...range(1, 20, 1), ...range(25, 240, 5)], start: 15 },
  steps: { one: 'Schritt', many: 'Schritte', values: [...range(250, 10000, 250), ...range(10500, 40000, 500)], start: 2000 },
  stufe: { one: 'Stufe', many: 'Stufen', values: [1, 2, 3], start: 1 },
};
export const LEVELS = ['etwas', 'deutlich', 'stark'];
export const EFFORT = ['leicht', 'mittel', 'stark'];
/** Sprechprobe – so ist die Stufe für jeden eindeutig */
export const EFFORT_HINT = ['Singen ginge noch', 'Reden geht, Singen nicht', 'nur einzelne Wörter'];

/** A367 (Enrico 17.12. 18:16): Teil eines Stücks, Tellers, Glases … zum Antippen */
export const SHARES: [number, string][] = [[0.25, 'Ein Viertel'], [0.333, 'Ein Drittel'], [0.5, 'Die Hälfte'], [0.667, 'Zwei Drittel'], [0.75, 'Drei Viertel'], [1, 'Alles']];
const SHARE_OF = ['st', 'sch', 'lo', 'hv', 'por', 'be', 'te', 'gl', 'ta', 'dr', 'fl', 'do', 'pk'];
export const canShare = (unit: string): boolean => SHARE_OF.includes(unit);
export const shareName = (n: number): string => SHARES.find(([v]) => Math.abs(v - n) < 0.004)?.[1] ?? '';
/** Drittel lassen sich als Kommazahl schlecht lesen: 0.667 → „2/3“, 1.333 → „1 1/3“ */
function counted(n: number, unit: string): string {
  const whole = Math.floor(n); const rest = n - whole;
  const part = !canShare(unit) ? '' : Math.abs(rest - 1 / 3) < 0.004 ? '1/3' : Math.abs(rest - 2 / 3) < 0.004 ? '2/3' : '';
  return part ? `${whole ? `${de(whole)} ` : ''}${part}` : de(n);
}

/** Zahl deutsch: 0.5 → „0,5“, 2000 → „2.000“ */
const DE = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 3 }); // A446: einmal angelegt – `toLocaleString` baut ihn bei jeder Zahl neu
export const de = (n: number): string => DE.format(n);
/** Menge mit Einheit: „1,5 Scheiben“, „Menge offen“, „deutlich“ */
export function qty(n: number | null | undefined, unit: string): string {
  if (unit === 'stufe') return n == null ? '' : (LEVELS[n - 1] ?? '');
  if (n == null) return 'Menge offen';
  const u = UNITS[unit];
  return `${counted(n, unit)} ${u ? (n <= 1 ? u.one : u.many) : unit}`;
}
export const unitName = (unit: string): string => UNITS[unit]?.many ?? unit;
/** A502 (Enrico 24.12. 16:36 „hier fehlt immer die Angabe Gramm. Es ist nicht immer eine Portion“): zur Auswahl ausgeschrieben, nicht „g“ */
export const isBare = (unit: string): boolean => unit === 'g' || unit === 'ml';
export const countName = (unit: string): string => (unit === 'g' ? 'Gramm' : unit === 'ml' ? 'Milliliter' : UNITS[unit]?.one ?? unit);
/** Getippte Menge: deutsche oder englische Schreibweise, höchstens zwei Nachkommastellen; außerhalb der Grenzen → null */
export function typedNumber(text: string, min: number, max: number): number | null {
  const t = text.trim().replace(/\s/g, ''); if (!/^\d{1,6}([.,]\d{1,3})?$/.test(t)) return null;
  const n = Math.round(Number(t.replace(',', '.')) * 100) / 100;
  return n >= min && n <= max ? n : null;
}
/** Nächste Raste zu einem Wert (z. B. letzte Menge) */
export function nearest(values: number[], want: number): number {
  let best = 0;
  values.forEach((v, i) => { if (Math.abs(v - want) < Math.abs(values[best]! - want)) best = i; });
  return best;
}

/** Nährwert: `lt` = „unter“ (Angabe „<0,5“), zählt beim Rechnen als 0 (Doc: „Was das Foto lehrt“) */
export interface Val { v: number; lt?: true }
/** Eingabe „4,6“, „<0,5“, „0,191 g“ → Wert; leer oder unlesbar → null */
export function parseVal(text: string): Val | null {
  const m = /^\s*(<|unter\s+)?\s*(\d+(?:[.,]\d+)?)\s*(?:g|kcal|mg)?\s*$/i.exec(text);
  if (!m) return null;
  const v = Number(m[2]!.replace(',', '.'));
  return m[1] ? { v, lt: true } : { v };
}
export const showVal = (x: Val | undefined): string => (x ? `${x.lt ? '<' : ''}${String(x.v).replace('.', ',')}` : '');
