/**
 * A419 (Doc A418 N4/N5/N7, Enrico 20.12. 15:27 „Das soll wie bei foodlex sein. es muss so genau wie möglich gehen“): Nährwerttabelle wie auf
 * der Packung für „Nährwerte berechnen“ und „Gericht zusammenstellen“. Gerechnet wird immer mit allen Nachkommastellen; gerundet wird erst in
 * der Anzeige nach der EU-Leitlinie zu Toleranzen und Rundung (Europäische Kommission, Dezember 2012, Tabelle 4). Fehlt bei einer Zutat ein
 * Wert, gibt es für diesen Nährstoff keine Summe – genannt wird, bei welcher Zutat er fehlt, nie geschätzt (wie `sumNutrients`).
 * Je 100 g gilt für das gewogene Fertiggewicht, wenn es eingetragen ist (N5), sonst für das Rohgewicht der Zutaten (wie Foodlex).
 */
import type { NutrientId, Nutrients } from './data';
import { de } from './units';

/** Reihenfolge wie in der Nährwertdeklaration (LMIV Anhang XV); Ballaststoffe freiwillig, deshalb nach Eiweiß nur, wenn alle Zutaten sie haben */
export const TABLE_ROWS: { id: NutrientId; name: string; sub?: true }[] = [
  { id: 'kcal', name: 'Energie' }, { id: 'fett', name: 'Fett' }, { id: 'gesf', name: 'davon gesättigte Fettsäuren', sub: true },
  { id: 'kh', name: 'Kohlenhydrate' }, { id: 'zucker', name: 'davon Zucker', sub: true }, { id: 'ballast', name: 'Ballaststoffe' },
  { id: 'eiweiss', name: 'Eiweiß' }, { id: 'salz', name: 'Salz' },
];
/** LMIV Anhang XIV: 1 kcal = 4,184 kJ – nur, wenn die Quelle keine kJ nennt */
export const KJ_PER_KCAL = 4.184;
export const ROUND_SOURCE = { name: 'Europäische Kommission: Leitfaden zu Toleranzen für die Nährwertkennzeichnung, Dezember 2012, Tabelle 4', url: 'https://archiv.gdch.de/fileadmin/downloads/Netzwerk_und_Strukturen/Fachgruppen/Lebensmittelchemiker/Arbeitsgruppen/fde/guidance_tolerances_december_2012_de.pdf' };

/** Eine Zutat mit ihren Werten je 100 g bzw. ml und dem Gewicht in der Rechnung; `kj` je 100, wenn die Quelle ihn nennt (BLS) */
export interface Part { name: string; grams: number | null; per100?: Nutrients; kj?: number; /** A420: Gewicht aus einem Richtgewicht, nicht gewogen – Text für den Hinweis */ approx?: string }
export interface NutriTable {
  /** Summe der Zutaten (Rohgewicht) in g bzw. ml; null, wenn bei einer Zutat das Gewicht fehlt */
  raw: number | null;
  /** worauf sich „je 100 g“ bezieht: gewogenes Fertiggewicht oder Rohgewicht */
  base: number | null; done: boolean;
  /** ungerundet: ganzes Rezept, je 100 g, je Portion; fehlt ein Wert, bleibt der Nährstoff weg */
  total: Partial<Record<NutrientId | 'kj', number>>; per100: Partial<Record<NutrientId | 'kj', number>>; portion: Partial<Record<NutrientId | 'kj', number>>;
  /** Nährstoff → Zutaten ohne diesen Wert */
  gaps: Partial<Record<NutrientId, string[]>>;
  /** Zutaten ohne Gewicht */
  noWeight: string[];
  /** A420: Zutaten mit Richtgewicht statt gewogen – dann steht „≈“ vor den Werten */
  approx: string[];
}
const val = (n: Nutrients | undefined, id: NutrientId): number | undefined => { const x = n?.[id]; return x ? (x.lt ? 0 : x.v) : undefined; };

export function nutriTable(parts: Part[], o: { portions: number; done?: number | null }): NutriTable {
  const noWeight = parts.filter((p) => p.grams == null || !(p.grams >= 0)).map((p) => p.name);
  const raw = noWeight.length || !parts.length ? null : parts.reduce((a, p) => a + p.grams!, 0);
  const done = !!o.done && o.done > 0;
  const base = done ? o.done! : raw;
  const total: NutriTable['total'] = {}; const gaps: NutriTable['gaps'] = {};
  if (!noWeight.length && parts.length) {
    for (const { id } of TABLE_ROWS) {
      const miss = parts.filter((p) => val(p.per100, id) === undefined).map((p) => p.name);
      if (miss.length) gaps[id] = miss; else total[id] = parts.reduce((a, p) => a + (val(p.per100, id)! * p.grams!) / 100, 0);
    }
    if (total.kcal !== undefined) total.kj = parts.reduce((a, p) => a + ((p.kj ?? val(p.per100, 'kcal')! * KJ_PER_KCAL) * p.grams!) / 100, 0);
  }
  const scale = (k: number | null) => (k == null ? {} : Object.fromEntries(Object.entries(total).map(([id, v]) => [id, v * k])));
  return { raw, base, done, total, per100: scale(base ? 100 / base : null), portion: scale(o.portions > 0 ? 1 / o.portions : null), gaps, noWeight, approx: parts.flatMap((p) => (p.approx ? [p.approx] : [])) };
}

const r1 = (v: number) => Math.round(v * 10) / 10; const r2 = (v: number) => Math.round(v * 100) / 100;
/** Anzeige nach EU-Leitlinie Tabelle 4 – nur hier wird gerundet */
export function shownValue(id: NutrientId | 'kj', v: number): string {
  if (id === 'kcal' || id === 'kj') return `${de(Math.round(v))} ${id === 'kj' ? 'kJ' : 'kcal'}`;
  if (id === 'salz') return v >= 1 ? `${de(r1(v))} g` : v > 0.0125 ? `${de(r2(v))} g` : v > 0 ? '< 0,01 g' : '0 g';
  if (id === 'gesf') return v >= 10 ? `${de(Math.round(v))} g` : v > 0.1 ? `${de(r1(v))} g` : v > 0 ? '< 0,1 g' : '0 g';
  return v >= 10 ? `${de(Math.round(v))} g` : v > 0.5 ? `${de(r1(v))} g` : v > 0 ? '< 0,5 g' : '0 g';
}
/** A421: „≈“ nur vor einer echten Zahl – nicht vor „< 0,5 g“ oder „0 g“ (liest sich sonst schief) */
export const approxText = (ap: string, shown: string): string => (ap && !shown.startsWith('<') && !/^0 /.test(shown) ? ap + shown : shown);
/** Energie wie auf der Packung: „1.046 kJ / 250 kcal“ */
export const energyText = (x: Partial<Record<NutrientId | 'kj', number>>): string => (x.kcal === undefined ? '' : `${shownValue('kj', x.kj ?? x.kcal * KJ_PER_KCAL)} / ${shownValue('kcal', x.kcal)}`);
/** Vitamine und Mineralstoffe: Vitamin A, Folsäure, Chlorid, Calcium, Phosphor, Magnesium, Jod, Kalium 3 Stellen, alle übrigen 2 (Tabelle 4) */
const THREE = /^(vitamin-a|folsäure|chlorid|calcium|phosphor|magnesium|jod|kalium)$/;
export const shownExtra = (id: string, v: number): number => { if (v <= 0) return 0; const d = THREE.test(id) ? 3 : 2; const p = Math.pow(10, d - Math.ceil(Math.log10(v))); return Math.round(v * p) / p; };
