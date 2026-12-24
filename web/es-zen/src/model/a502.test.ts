/** A502 (F-282): „Gramm“ bzw. „Milliliter“ beim eigenen Produkt; Feld liegt beim Tippen nicht hinter dem Haupt-Knopf */
import { describe, expect, it } from 'vitest';
import { coveredBy } from '../../../src/workspace/keyboard';
import form from '../ui/FoodForm.tsx?raw';
import * as D from './data';
import { countName, isBare } from './units';

describe('A502 Gramm am eigenen Produkt', () => {
  it('ausgeschrieben, nicht als Kürzel', () => {
    expect(['g', 'ml', 'st', 'por'].map(countName)).toEqual(['Gramm', 'Milliliter', 'Stück', 'Portion']);
    expect(['g', 'ml', 'st', ''].map(isBare)).toEqual([true, true, false, false]);
  });
  it('steht im Formular zur Wahl, ohne Frage nach dem Gewicht', () => {
    expect(form).toContain('...PLAIN[props.cat].filter((u) => !isBare(u)), base]');
    expect(form).toContain('{bare ? <p');
  });
  it('Produkt ohne Portion zählt nur in Gramm und rechnet richtig', () => {
    const f: D.Food = { id: 'q', name: 'Quark', cat: 'essen', base: 'g', per100: { kcal: { v: 70 } }, created: 1 };
    expect(D.tileFromFood(f).units).toEqual(['g']);
    const s = { foods: [f] }; const g = D.gramsOf(s, { ref: 'q', unit: 'g', amount: 250 });
    expect(g).toBe(250); expect(D.sumNutrients(D.partsOf(s, 'q', g, [])).kcal).toBe(175);
  });
});
describe('A502 Feld und stehender Knopf', () => {
  const area = { top: 100, bottom: 480 };
  it('verdeckt: rollt genau so weit wie nötig', () => expect(coveredBy({ top: 390, bottom: 445 }, area, 420)).toBe(47));
  it('frei: rollt nicht', () => expect(coveredBy({ top: 200, bottom: 255 }, area, 420)).toBe(0));
  it('ohne Knopf zählt der untere Rand', () => expect(coveredBy({ top: 440, bottom: 495 }, area, null)).toBe(37));
  it('großes Feld: der Anfang bleibt sichtbar', () => expect(coveredBy({ top: 150, bottom: 900 }, area, 420)).toBe(28));
});
