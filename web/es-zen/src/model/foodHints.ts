/**
 * A365 (F-282, Doc A362, Schritt 6): Zucker und gesättigte Fette im Schnitt der letzten 7 abgeschlossenen Tage – reine Logik.
 * Feste Schutzregeln: nur mit Essen an mindestens 5 von 7 Tagen · nie Kalorien nennen · nie zu weniger Essen raten · einzeln abschaltbar.
 * Der Anteil an der Energie allein reicht nicht: Wer wenig isst, läge schon mit wenig Zucker darüber. Ein Hinweis kommt deshalb nur, wenn
 * Anteil UND Menge über dem Richtwert liegen, und nie bei wenig eingetragenem Essen, bei Untergewicht oder unter 19.
 * Grenzen nur mit Quelle ändern. Quellen nachgeschlagen am 17.12.2026.
 */
import * as D from './data';
import { type Source, listText, young } from './habitRate';
import { POOL, poolById } from './pool';

type S = Pick<D.State, 'foods'>;
export type FoodTip = 'zucker' | 'gesf';
export const FOOD_SOURCES: Record<FoodTip, Source> = {
  zucker: { name: 'Konsensuspapier von DAG, DDG und DGE nach WHO', url: 'https://webarchiv.it.ls.tum.de/kem.wzw.tum.de/fileadmin/pdf/Konsensuspapier_Zucker_DAG_DDG_DGE_2018.pdf' },
  gesf: { name: 'DGE, Fragen und Antworten zur Leitlinie Fett', url: 'https://www.dge.de/fileadmin/dok/presse/meldungen/2011-2018/FAQ-Fett-LL-2v.pdf' },
};
/** 10 % der Energie; in g bei 2.000 kcal (Zucker 4 kcal/g, Fett 9 kcal/g) */
const LIMIT: Record<FoodTip, { share: number; g: number; kcal: number }> = { zucker: { share: 0.1, g: 50, kcal: 4 }, gesf: { share: 0.1, g: 22, kcal: 9 } };
export const MIN_DAYS = 5;
/** Steht im Schnitt weniger da, fehlen Einträge oder es wird wenig gegessen – beides kein Anlass für einen Hinweis */
const ENOUGH = 1500;

/**
 * Freier Zucker ist zugesetzter Zucker, dazu Honig, Sirup und Saft – nicht der aus Obst, Gemüse und Milch. Packungen nennen nur den gesamten.
 * Geschätzt wird je Gruppe der Liste, wie viel g je 100 g von Natur aus drin ist (Milch und Naturjoghurt: Werte aus poolValues.json, 4,5 bis 5,2).
 */
const NATURAL: Record<string, number> = { Obst: 100, Gemüse: 100, 'Hülsenfrüchte und Pflanzliches': 100, 'Nüsse und Kerne': 100, 'Milchprodukte und Ei': 5.2, 'Milch und Pflanzendrinks': 5.2, Kaffee: 5.2, 'Brot und Backwaren': 5.2, 'Müsli und Flocken': 5.2, Beilagen: 5.2, Gerichte: 5.2, 'Fleisch und Wurst': 5.2, Fisch: 5.2 };
const SWEETENED = new Set(['Apfelmus']); // gezuckert in der Quelle: etwa so viel wie im Apfel ist von Natur aus drin
const BY_NAME = new Map(POOL.filter((i) => i.cat === 'essen' || i.cat === 'trinken').map((i) => [i.name.toLowerCase(), i]));
export function naturalSugar(s: S, ref: string | undefined, name: string): number {
  const own = s.foods.find((f) => f.id === ref); const i = own ? BY_NAME.get(own.name.trim().toLowerCase()) : (poolById(ref) ?? BY_NAME.get(name.toLowerCase()));
  if (i) return SWEETENED.has(i.name) ? 11.5 : (NATURAL[i.group] ?? 0);
  return /milch(?!reis|schoko|schnitte)|joghurt|jogurt|quark|skyr|kefir|käse/i.test(own?.name ?? name) ? 5.2 : 0;
}
interface Part { name: string; kcal: number; zucker: number; gesf: number }
/** Teile eines Eintrags mit bekannten Werten */
function partsIn(s: S, e: D.Entry): Part[] {
  const adds = e.adds ?? []; const names = [{ name: e.name, ref: e.ref }, ...adds];
  return D.partsOf(s, e.ref, D.gramsOf(s, e), adds).flatMap((x, i) => {
    const n = D.nutrientsOf(x.per100, x.grams); if (n.kcal === undefined || x.grams === null) return [];
    const at = names[i]!; const z = n.zucker ?? 0;
    return [{ name: at.name, kcal: n.kcal, zucker: Math.max(0, z - (naturalSugar(s, at.ref, at.name) * x.grams) / 100), gesf: n.gesf ?? 0 }];
  });
}
export interface FoodWeek { /** Tage mit Essen */ days: number; kcal: number; zucker: number; gesf: number; /** woraus am meisten kam */ top: Record<FoodTip, string[]> }
/** Die 7 Tage bis `day`, an heute bis gestern: Ein angefangener Tag zöge den Schnitt nach unten */
export function foodWeek(s: S, p: D.Profile, day: string, today: string): FoodWeek {
  const to = day < today ? day : D.addDays(today, -1); const from = D.addDays(to, -6);
  const l = p.entries.filter((e) => (e.cat === 'essen' || e.cat === 'trinken') && e.day >= from && e.day <= to);
  const ate = new Set(l.filter((e) => e.cat === 'essen').map((e) => e.day)); const n = ate.size || 1;
  const parts = l.filter((e) => ate.has(e.day)).flatMap((e) => partsIn(s, e)); const avg = (k: 'kcal' | FoodTip) => parts.reduce((a, x) => a + x[k], 0) / n;
  const top = (k: FoodTip) => { const m = new Map<string, number>(); for (const x of parts) m.set(x.name, (m.get(x.name) ?? 0) + x[k]); return [...m].filter(([, v]) => v / n >= 5).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([name]) => name); };
  return { days: ate.size, kcal: avg('kcal'), zucker: avg('zucker'), gesf: avg('gesf'), top: { zucker: top('zucker'), gesf: top('gesf') } };
}
/** Untergewicht nach WHO (BMI unter 18,5) – nur mit Größe und Gewicht bekannt */
const thin = (p: D.Profile, day: string): boolean => { const kg = p.base.weights.filter((w) => w.day <= day).at(-1)?.kg; const m = (p.base.height ?? 0) / 100; return !!kg && m > 0.5 && kg / (m * m) < 18.5; };
export interface FoodNote { id: FoodTip; title: string; text: string; source: Source }
export function foodNotes(s: S, p: D.Profile, day: string, today: string): FoodNote[] {
  if (!D.showsNumbers(p) || young(p) || thin(p, day)) return [];
  const w = foodWeek(s, p, day, today); if (w.days < MIN_DAYS || w.kcal < ENOUGH) return [];
  const over = (k: FoodTip) => { const l = LIMIT[k]; return w[k] > l.g && (w[k] * l.kcal) / w.kcal > l.share; };
  const when = day < today ? `der 7 Tage bis ${D.dayDate(day).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}` : 'der 7 Tage bis gestern';
  const from = (k: FoodTip) => (w.top[k].length ? ` Am meisten kam aus: ${listText(w.top[k])}.` : '');
  return [
    ...(over('zucker') ? [{ id: 'zucker' as const, title: 'Zucker: über dem Richtwert', text: `Geschätzt rund ${Math.round(w.zucker / 5) * 5} g freier Zucker am Tag, im Schnitt ${when}. WHO und DGE nennen als Richtwert höchstens ein Zehntel der Energie, das sind meist rund 50 g.${from('zucker')} Zucker aus Obst, Gemüse und Milch zählt nicht mit. Iss deshalb nicht weniger. Wenn du magst, tausch etwas aus, zum Beispiel ein süßes Getränk gegen Wasser oder Tee.`, source: FOOD_SOURCES.zucker }] : []),
    ...(over('gesf') ? [{ id: 'gesf' as const, title: 'Gesättigte Fette: über dem Richtwert', text: `Geschätzt rund ${Math.round(w.gesf)} g am Tag, im Schnitt ${when}. Die DGE nennt als Richtwert höchstens ein Zehntel der Energie, das sind meist rund 22 g.${from('gesf')} Iss deshalb nicht weniger. Es kommt auf die Art an: Pflanzenöl, Nüsse und fetter Fisch enthalten mehr ungesättigte Fette.`, source: FOOD_SOURCES.gesf }] : []),
  ];
}
