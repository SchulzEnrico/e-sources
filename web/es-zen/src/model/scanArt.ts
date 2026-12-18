/**
 * A380 (F-282, Doc A379 SC1–SC6): Art eines Produkts am Strichcode – Essen, Trinken oder Genussmittel.
 * Die Nummer selbst verrät die Art nicht. Vorschlag nur aus der Antwort von Open Food Facts (Kategorien, sonst Alkohol und ml),
 * immer „bitte prüfen“ und immer von Hand änderbar. Nicht erkannt → nichts vorgewählt.
 * Genussmittel heißt in ES-zen „Gewohnheiten“. Alkohol über 0,5 % vol ist Genussmittel und zählt zugleich als Trinkmenge:
 * Solche Produkte stehen unter „Trinken“ und zählen mit Einwilligung von selbst unter Gewohnheiten (habitRate.ts).
 */
import { type Food, type State, putFood } from './data';
import type { OffFood } from './openFood';

export type Art = 'essen' | 'trinken' | 'genuss';
export const ARTS: { id: Art; name: string; hint: string }[] = [
  { id: 'essen', name: 'Essen', hint: 'Lebensmittel, Gerichte' },
  { id: 'trinken', name: 'Trinken', hint: 'auch alkoholfrei bis 0,5 % vol' },
  { id: 'genuss', name: 'Genussmittel', hint: 'Alkohol über 0,5 % vol, Tabak, Vape …' },
];
export const artName = (a: Art): string => ARTS.find((x) => x.id === a)!.name;
/** Ab hier ist ein Getränk Genussmittel (Enrico 18.12. 14:18: „erst über 0,5 % vol“) */
export const GENUSS_VOL = 0.5;

const has = (cats: string[], ...keys: string[]) => cats.some((c) => keys.some((k) => c === `en:${k}` || c.endsWith(`:${k}`)));
const ALC = ['alcoholic-beverages', 'beers', 'wines', 'spirits', 'ciders', 'liqueurs', 'sparkling-wines', 'cocktails'];
const NON_ALC = ['non-alcoholic-beverages', 'alcohol-free-beers', 'non-alcoholic-beers', 'alcohol-free-wines', 'non-alcoholic-wines'];
const DRINK = ['beverages', 'waters', 'coffees', 'teas', 'energy-drinks', 'sodas', 'juices', 'milks', 'plant-based-milks', 'dairy-drinks', 'drinkable-yogurts', 'plant-based-beverages', 'syrups'];
const SUPP = ['dietary-supplements', 'food-supplements', 'vitamins', 'minerals-supplements'];

export interface ArtGuess {
  /** null = nicht erkannt, nichts vorwählen */
  art: Art | null;
  /** woran erkannt, in Worten – für „bitte prüfen“ */
  why: string;
  /** laut Open Food Facts ein Nahrungsergänzungsmittel (Teil B: gehört in den Medikamenten-Plan) */
  supp?: true;
}

/** SC1: A2 – erst die Kategorie, sonst Alkohol und ml. Schon ein Schluss, kein Wissen: nur Vorschlag. */
export function artOf(off: Pick<OffFood, 'cats' | 'vol' | 'base'>): ArtGuess {
  const cats = off.cats ?? [];
  const supp = has(cats, ...SUPP) ? { supp: true as const } : {};
  const nonAlc = has(cats, ...NON_ALC);
  if (off.vol !== undefined && off.vol > GENUSS_VOL) return { art: 'genuss', why: `${String(off.vol).replace('.', ',')} % vol Alkohol`, ...supp };
  if (has(cats, ...ALC) && !nonAlc && off.vol === undefined) return { art: 'genuss', why: 'alkoholisches Getränk – den Alkohol bitte von der Packung eintragen', ...supp };
  if (has(cats, ...DRINK) || nonAlc || has(cats, ...ALC)) return { art: 'trinken', why: off.vol !== undefined ? `Getränk mit ${String(off.vol).replace('.', ',')} % vol` : 'Getränk', ...supp };
  if (supp.supp) return { art: null, why: 'Nahrungsergänzungsmittel', supp: true };
  if (cats.length) return { art: 'essen', why: 'Lebensmittel', ...supp };
  if (off.vol !== undefined && off.vol > 0) return { art: 'trinken', why: `${String(off.vol).replace('.', ',')} % vol – vermutlich ein Getränk` };
  if (off.base === 'ml') return { art: 'trinken', why: 'Menge in ml – vermutlich ein Getränk' };
  return { art: null, why: '' };
}

/** Art eines eigenen Produkts: Trinken über 0,5 % vol laut Packung ist Genussmittel */
export const artOfFood = (f: Pick<Food, 'cat' | 'vol'>): Art => (f.cat === 'trinken' && f.vol && f.vol.v > GENUSS_VOL && !f.vol.lt ? 'genuss' : f.cat);

/** SC6 (Korrigieren): eigenes Produkt nach Essen oder Trinken verschieben – Kacheln wandern mit, alte Einträge bleiben, wie sie sind */
export function moveFood(s: State, id: string, cat: 'essen' | 'trinken'): State {
  const f = s.foods.find((x) => x.id === id);
  return !f || f.cat === cat || f.dish ? s : putFood(s, { ...f, cat });
}
