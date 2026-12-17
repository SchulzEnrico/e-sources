import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as S from './stats';
import { tables } from './table';

const T = '2026-12-17';
const e = (id: string, o: Partial<D.Entry>): D.Entry => ({ id, day: T, cat: 'trinken', name: 'Wasser', unit: 'ml', amount: 300, time: '08:00', created: 1, ...o });
const p = { ...D.activeProfile(D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#e4522c' }))!, entries: [e('a', {}), e('b', { amount: 200 }), e('c', { day: '2026-12-16', amount: 900 }), e('d', { cat: 'essen', name: 'Brot', unit: 'sch', amount: 1 })] };
describe('Tagesbericht', () => {
  it('Zeitraum „Tag“: heute oder der gewählte Tag, nie die Zukunft; ohne Wahl bleibt es die Woche', () => {
    expect(S.daysOf({ span: 't' }, T)).toEqual([T]); expect(S.daysOf({ span: 't' }, T, '2026-12-16')).toEqual(['2026-12-16']); expect(S.daysOf({ span: 't' }, T, '2027-01-01')).toEqual([T]); expect(S.daysOf(undefined, T)).toHaveLength(7);
  });
  it('nur dieser Tag, mit Summe und ohne „am häufigsten“', () => {
    const l = S.sections({ foods: [] }, p, [T]); const drink = l.find((x) => x.id === 'trinken')!;
    expect(S.dayFacts(drink)).toEqual(['Getrunken am Tag: 500 ml']); expect(drink.rows[0]!.lines).toHaveLength(2); expect(S.dayFacts(l.find((x) => x.id === 'essen')!)).toEqual([]);
    expect(tables({ foods: [] }, p, [T], (c) => S.isOn(p, c)).find((x) => x.name === 'Trinken.csv')!.text).not.toContain('900');
  });
});
import { typedNumber } from './units';
describe('Getippte Mengen', () => {
  it('Komma und Punkt, zwei Nachkommastellen, Grenzen, Unsinn', () => {
    expect(typedNumber('32', 0.01, 100)).toBe(32); expect(typedNumber('71,5', 0.01, 400)).toBe(71.5); expect(typedNumber(' 0.755 ', 0.01, 9)).toBe(0.76);
    for (const x of ['', '0', '5000', 'abc', '1,2,3', '-4', '<5']) expect(typedNumber(x, 0.01, 2000)).toBeNull();
  });
});

describe('Flüssigkeit zum Pulver', () => {
  const foods: D.Food[] = [{ id: 'pulver', name: 'Pulver', cat: 'essen', base: 'g', created: 1, portion: { unit: 'lo', amount: 30 }, per100: { kcal: { v: 400 } } }, { id: 'hafer', name: 'Haferdrink Probe', cat: 'trinken', base: 'ml', created: 1, per100: { kcal: { v: 60 } } }];
  const mix = e('m', { cat: 'essen', name: 'Pulver', ref: 'pulver', unit: 'lo', amount: 1, adds: [{ name: 'Haferdrink Probe', ref: 'hafer', unit: 'ml', amount: 300 }] }); const q = { ...p, entries: [mix, e('w', { amount: 200 })] };
  it('zählt beim Trinken mit, die Nährwerte aber nur einmal', () => {
    const x = S.sections({ foods }, q, [T]).find((y) => y.id === 'trinken')!; expect(S.dayFacts(x)).toContain('Getrunken am Tag: 500 ml'); expect(x.rows[0]!.lines).toContain('08:00  Haferdrink Probe, 300 ml (mit Pulver)');
    expect(S.dayNutrients({ foods }, [mix]).sum.kcal).toBe(300); expect(S.mlOf({ foods }, mix)).toBe(300); expect(S.mlOf({ foods }, { ...mix, adds: undefined })).toBeNull();
  });
});
import { cleanExtra, extraAmount, ownExtra } from './extras';
describe('Vitamine, Spurenelemente und eigene Felder', () => {
  const foods: D.Food[] = [{ id: 'v', name: 'Saft Probe', cat: 'trinken', base: 'ml', created: 1, per100: { kcal: { v: 40 } }, extra: [{ ...ownExtra('Eisen', 'mg'), val: { v: 1.4 } }, { ...ownExtra('vitamin c', 'mg'), val: { v: 30 } }, { ...ownExtra('Kreatin', 'g'), val: { v: 0.5, lt: true } }] }];
  const drink = (id: string, ml: number) => e(id, { name: 'Saft Probe', ref: 'v', amount: ml }); const q = { ...p, numbers: true, entries: [drink('1', 200), drink('2', 100), e('3', {})] };
  it('rechnet je Menge um, summiert den Tag, bekannte Namen finden sich', () => {
    expect(foods[0]!.extra![1]!.id).toBe('vitamin-c'); const n = S.dayNutrients({ foods }, q.entries); expect(n.extra.map((x) => [x.name, +x.v.toFixed(3), x.n])).toEqual([['Vitamin C', 90, 2], ['Eisen', 4.2, 2], ['Kreatin', 0, 2]]);
    expect(S.extraText(n)).toBe('Soweit angegeben: Vitamin C 90 mg · Eisen 4,2 mg · Kreatin 0 g'); const csv = tables({ foods }, q, [T], (c) => c === 'naehr')[0]!.text; expect(csv).toContain('Vitamin C (mg, soweit angegeben)'); expect(csv).toContain(';90;4,2;0');
  });
  it('kleine Mengen genauer; Unsinn aus Dateien fällt weg, der Rest bleibt', () => {
    expect(extraAmount({ v: 0.349, unit: 'µg' })).toBe('0,35 µg'); expect(extraAmount({ v: 240.4, unit: 'mg' })).toBe('240 mg');
    expect(cleanExtra([foods[0]!.extra![0], { id: 'x' }, { id: 'y', name: 'y', unit: 'kg', val: { v: 1 } }])).toHaveLength(1); expect(D.cleanFoods(JSON.parse(JSON.stringify(foods)))).toEqual(foods);
  });
});
