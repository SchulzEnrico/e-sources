/**
 * A420 (Enrico 20.12. 15:39 „Eigelb in Gramm … eine Empfehlung … Wir bauen dass dann erstmal nach deinem Vorschlag“): Richtgewichte für
 * übliche Einheiten (Stück, EL, TL, Prise) an Zutaten aus dem BLS 4.0 – **nur mit Quelle**. Quelle ist die USDA FoodData Central, Datensatz
 * SR Legacy (gemeinfrei, CC0 1.0); je Wert die FDC-Nummer und die Portion, wie die USDA sie nennt. Werte am 20.12.2026 nachgesehen.
 * Nichts umgerechnet oder geschätzt: Steht eine Einheit nicht in der Quelle (z. B. EL Mehl – USDA nennt nur 1 Tasse), gibt es sie nicht.
 * Wer selbst wiegt, speichert das Gewicht an der Zutat (`Add.per`), es geht immer vor dem Richtgewicht und wird fürs nächste Mal gemerkt.
 */
import { BLS_PREFIX } from './bls';

export const RICHT_SOURCE = { name: 'USDA FoodData Central, SR Legacy', license: 'gemeinfrei (CC0 1.0)', url: 'https://fdc.nal.usda.gov', checked: '20.12.2026' };
export interface Richt { g: number; fdc: number; usda: string }
/** BLS-Code → Einheit → Richtgewicht in g für 1 Einheit */
export const RICHT: Record<string, Record<string, Richt>> = {
  E112100: { st: { g: 17, fdc: 172184, usda: 'Egg, yolk, raw, fresh – 1 large' } }, // Hühnerei Eigelb, roh
  E113100: { st: { g: 33, fdc: 172183, usda: 'Egg, white, raw, fresh – 1 large' } }, // Hühnerei Eiklar, roh
  E111100: { st: { g: 50, fdc: 171287, usda: 'Egg, whole, raw, fresh – 1 large' } }, // Hühnerei roh (ohne Schale)
  S111000: { tl: { g: 4.2, fdc: 169655, usda: 'Sugars, granulated – 1 tsp' } }, // Zucker weiß
  Q120000: { el: { g: 13.5, fdc: 171413, usda: 'Oil, olive, salad or cooking – 1 tbsp' }, tl: { g: 4.5, fdc: 171413, usda: 'Oil, olive, salad or cooking – 1 tsp' } }, // Olivenöl
  Q611000: { el: { g: 14.2, fdc: 173410, usda: 'Butter, salted – 1 tbsp' } }, // Butter mild gesäuert
  R111000: { tl: { g: 6, fdc: 173468, usda: 'Salt, table – 1 tsp' }, pr: { g: 0.4, fdc: 173468, usda: 'Salt, table – 1 dash' } }, // Speisesalz
  R113000: { tl: { g: 6, fdc: 173468, usda: 'Salt, table – 1 tsp' }, pr: { g: 0.4, fdc: 173468, usda: 'Salt, table – 1 dash' } }, // Jodsalz
};
/** Wie das Stück heißt, wenn es einen eigenen Namen hat („1 Eigelb“) */
export const PIECE_NAME: Record<string, string> = { E112100: 'Eigelb', E113100: 'Eiklar', E111100: 'Ei' };
const codeOf = (ref: string | undefined): string => (ref?.startsWith(BLS_PREFIX) ? ref.slice(BLS_PREFIX.length) : '');
export const richtOf = (ref: string | undefined, unit: string | undefined): Richt | undefined => (unit ? RICHT[codeOf(ref)]?.[unit] : undefined);
/** Einheiten mit Richtgewicht, Stück zuerst */
export const richtUnits = (ref: string | undefined): string[] => Object.keys(RICHT[codeOf(ref)] ?? {});
export const pieceName = (ref: string | undefined): string | undefined => PIECE_NAME[codeOf(ref)];
/** „Richtgewicht: 1 Eigelb etwa 17 g (USDA FoodData Central, FDC 172184)“ */
export const richtText = (ref: string | undefined, unit: string, one: string): string => {
  const r = richtOf(ref, unit); if (!r) return '';
  return `Richtgewicht: 1 ${unit === 'st' ? (pieceName(ref) ?? one) : one} etwa ${String(r.g).replace('.', ',')} g (${RICHT_SOURCE.name}, FDC ${r.fdc}: „${r.usda}“)`;
};
