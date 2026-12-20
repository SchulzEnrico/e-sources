import { describe, expect, it } from 'vitest';
import { readAmount, readLine, readRecipe } from './model/recipe';

describe('A420 Rezept übernehmen', () => {
  it('liest Mengen', () => {
    expect(readAmount('1,5')).toBe(1.5); expect(readAmount('½')).toBe(0.5); expect(readAmount('1 ½')).toBe(1.5); expect(readAmount('1/2')).toBe(0.5); expect(readAmount('x')).toBeNull();
  });
  it('liest Zeilen nur mit Menge am Anfang', () => {
    expect(readLine('200 g Mehl')).toMatchObject({ amount: 200, unit: 'g', name: 'Mehl' });
    expect(readLine('2 Eigelb')).toMatchObject({ amount: 2, unit: 'st', name: 'Eigelb' });
    expect(readLine('1 EL Olivenöl')).toMatchObject({ amount: 1, unit: 'el', name: 'Olivenöl' });
    expect(readLine('½ TL Salz')).toMatchObject({ amount: 0.5, unit: 'tl', name: 'Salz' });
    expect(readLine('0,5 l Milch')).toMatchObject({ amount: 500, unit: 'ml', name: 'Milch' });
    expect(readLine('1 kg Kartoffeln (festkochend)')).toMatchObject({ amount: 1000, unit: 'g', name: 'Kartoffeln' });
    expect(readLine('- 3 Eier')).toMatchObject({ amount: 3, unit: 'st', name: 'Eier' });
    expect(readLine('2-3 EL Zucker')).toBeNull(); // Spanne: nie raten
    expect(readLine('Salz und Pfeffer')).toBeNull();
  });
  it('trennt Titel, Portionen, Zutaten, Unklares und Zubereitung', () => {
    const d = readRecipe('Pfannkuchen\nFür 4 Portionen\nZutaten:\n250 g Mehl\n2 Eier\n500 ml Milch\nSalz nach Geschmack\n\nZubereitung:\nAlles verrühren.\n\n10 Min. quellen lassen.');
    expect(d.title).toBe('Pfannkuchen'); expect(d.makes).toBe(4);
    expect(d.lines.map((l) => l.name)).toEqual(['Mehl', 'Eier', 'Milch']);
    expect(d.left).toEqual(['Salz nach Geschmack']);
    expect(d.steps).toBe('Alles verrühren.\n\n10 Min. quellen lassen.');
  });
  it('Portionen nur, wenn sie dastehen', () => {
    expect(readRecipe('200 g Mehl').makes).toBeUndefined();
    expect(readRecipe('Portionen: 6\n200 g Mehl').makes).toBe(6);
  });
});

import * as D from './model/data';
import { setBls } from './model/bls';
import { RICHT, richtOf, richtUnits } from './model/richt';
import { nutriTable } from './model/nutriTable';
import { cleanWirks, editOnceTile, wirkText, wirksOf, withWirks } from './model/meds';
import { searchPool } from './model/pool';

describe('A420 Richtgewichte', () => {
  it('jedes Richtgewicht hat eine Quelle (FDC-Nummer und USDA-Portion)', () => {
    for (const [code, u] of Object.entries(RICHT)) for (const [unit, r] of Object.entries(u)) { expect(code).toMatch(/^[A-Z]\w{6}$/); expect(D.knownUnit(unit)).toBe(true); expect(r.fdc).toBeGreaterThan(100000); expect(r.usda).toMatch(/ – 1 /); expect(r.g).toBeGreaterThan(0); }
  });
  it('Eigelb 17 g, Mehl ohne EL (nicht in der Quelle)', () => {
    expect(richtOf('bls-E112100', 'st')?.g).toBe(17); expect(richtUnits('bls-C214100')).toEqual([]);
  });
  it('gewogen geht vor Richtgewicht, Tabelle nennt nur Richtgewichte', () => {
    setBls([{ id: 'bls-E112100', code: 'E112100', name: 'Hühnerei Eigelb, roh', group: 'Eier', cat: 'essen', base: 'g', per100: { kcal: { v: 345 } } }]);
    const s = { foods: [] };
    const a = D.calcParts(s, [{ name: 'Hühnerei Eigelb, roh', ref: 'bls-E112100', unit: 'st', amount: 2 }]);
    expect(a[0]!.grams).toBe(34); expect(a[0]!.approx).toContain('17 g');
    const b = D.calcParts(s, [{ name: 'Hühnerei Eigelb, roh', ref: 'bls-E112100', unit: 'st', amount: 2, per: 19 }]);
    expect(b[0]!.grams).toBe(38); expect(b[0]!.approx).toBeUndefined();
    expect(nutriTable(a, { portions: 1 }).approx).toHaveLength(1);
  });
});
describe('A420 Suche ohne Leerzeichen', () => {
  it('„Weizenmehl“ findet „Weizen Mehl, Type 405“', () => {
    expect(searchPool([{ name: 'Weizen Mehl, Type 405', group: 'Getreide' }], 'Weizenmehl')).toHaveLength(1);
  });
});
describe('A420 Wirkstoffe', () => {
  it('räumt auf, liest alte Texte, führt den Text mit', () => {
    expect(cleanWirks([{ name: ' Paracetamol ', menge: '500', unit: 'mg' }, { name: 'X', menge: '5', unit: 'kg' }, { name: '' }, 3])).toEqual([{ name: 'Paracetamol', menge: '500', unit: 'mg' }, { name: 'X', menge: '5' }]);
    expect(cleanWirks([])).toBeUndefined();
    expect(wirksOf({ wirk: 'Ibuprofen' })).toEqual([{ name: 'Ibuprofen' }]);
    const x = withWirks({ wirk: 'alt' } as { wirks?: { name: string; menge?: string }[]; wirk?: string }, [{ name: 'Paracetamol', menge: '500', unit: 'mg' }, { name: 'Ethanol', menge: '40', unit: '%' }]);
    expect(x.wirk).toBe('Paracetamol 500 mg, Ethanol 40 %'); expect(wirkText(x.wirks!)).toBe(x.wirk);
  });
  it('Kachel speichert Wirkstoffe über „Änderungen übernehmen“', () => {
    const p = { meds: { ok: { at: 1, v: 4 }, tiles: [{ id: 't', group: 'schmerz' as const, name: 'Thomapyrin', created: 1 }] } } as unknown as Parameters<typeof editOnceTile>[0];
    const r = editOnceTile(p, 't', { group: 'schmerz', name: 'Thomapyrin', wirks: [{ name: 'Paracetamol', menge: '250', unit: 'mg' }] });
    expect(r === 'twin' ? null : r.meds?.tiles?.[0]?.wirks).toEqual([{ name: 'Paracetamol', menge: '250', unit: 'mg' }]);
  });
});
