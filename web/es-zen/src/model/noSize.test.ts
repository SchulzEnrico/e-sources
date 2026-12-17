import { describe, expect, it } from 'vitest';
import * as D from './data';
import { darkToLight } from './light';

const food: D.Food = { id: 'c', name: 'Laugencroissant', cat: 'essen', base: 'g', per100: { kcal: { v: 530 }, kh: { v: 39.4 } }, portion: { unit: 'st', amount: 100 }, by: 'portion', noSize: true, created: 1 };
const s = { foods: [food] };
describe('Produkt je Stück ohne Gewicht (17.12.)', () => {
  it('zählt nur in Stück, nicht in Gramm', () => {
    expect(D.foodUnits(food)).toEqual(['st']);
    expect(D.foodUnits({ ...food, noSize: undefined })).toEqual(['st', 'g']);
    expect(D.gramsOf(s, { ref: 'c', unit: 'g', amount: 50 })).toBeNull();
  });
  it('1½ Stück = anderthalbfache Werte', () => {
    expect(D.sumNutrients(D.partsOf(s, 'c', D.gramsOf(s, { ref: 'c', unit: 'st', amount: 1.5 }), []))).toEqual({ kcal: 795, kh: 59.1 });
  });
  it('sagt „je 1 Stück“ statt „je 100 g“', () => {
    expect(D.per100Text(s, 'c').replace(/\u00a0/g, ' ')).toBe('je 1 Stück: 530 kcal · Kohlenhydrate 39,4 g'.replace('39,4', '39'));
    expect(D.cleanFoods([food])).toEqual([food]);
  });
});
describe('dunkles Bild umkehren', () => {
  const pic = (bg: number, ink: number) => { const d = new Uint8ClampedArray(4000); for (let i = 0; i < 1000; i++) d.fill(i % 7 ? bg : ink, i * 4, i * 4 + 4); return d; };
  it('nur bei heller Schrift auf Dunkel', () => {
    const dark = pic(35, 230); expect(darkToLight(dark)).toBe(true); expect(dark[4]).toBe(220);
    const paper = pic(220, 30); expect(darkToLight(paper)).toBe(false); expect(paper[4]).toBe(220);
  });
});
