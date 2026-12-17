import { describe, expect, it } from 'vitest';
import { addProfile, cleanFoods, cleanState, type Dish, dishFood, dishGaps, type Entry, EMPTY, entryNutrients, type Food, foodInfo, foodUnits, fileOf, partsOf, per100Text, putFood, type State, sumNutrients, tileFromFood } from './data';
import { fromEntry } from './habitRate';
import { foodWeek } from './foodHints';
import { mergeSides } from './merge';
import { POOL, suggestParts } from './pool';
import { entryText, mlOf, sections } from './stats';
import { tables } from './table';

const id = (name: string) => POOL.find((p) => p.name === name)!.id;
const add = (name: string, amount: number, unit: string) => ({ name, ref: id(name), amount, unit });
const kcal = (name: string, g: number) => sumNutrients([{ per100: foodInfo({ foods: [] }, id(name))!.per100, grams: g }]).kcal!;
const face = { kenn: { color: 1 }, accent: '#e4522c' };
const base = addProfile(EMPTY, 'A', face);
const pulver: Food = { id: 'pulver', name: 'Pulver', cat: 'essen', base: 'g', per100: { kcal: { v: 400 }, eiweiss: { v: 80 } }, portion: { unit: 'lo', amount: 30 }, created: 1 };
const dish = (parts: Dish['parts'], makes = 1): Dish => ({ parts, makes });
const make = (s: State, d: Dish, cat: 'essen' | 'trinken' = 'essen', unit = 'por') => { const f = dishFood(s, { id: 'g', name: 'Gericht', cat, unit, dish: d, created: 2 }); return { s: putFood(s, f), f }; };
const entry = (x: Partial<Entry>): Entry => ({ id: 'e', day: '2026-12-10', cat: 'essen', name: 'Gericht', unit: 'por', amount: 1, time: '12:00', ref: 'g', created: 3, ...x });

describe('A369 ES-zen: Gerichte aus mehreren Lebensmitteln (N4)', () => {
  it('rechnet aus den Zutaten, je Portion und für einen Teil davon', () => {
    const { s, f } = make(base, dish([add('Brot', 400, 'g'), add('Butter', 40, 'g')], 4));
    const all = kcal('Brot', 400) + kcal('Butter', 40);
    expect(entryNutrients(s, entry({})).kcal).toBeCloseTo(all / 4, 0); expect(entryNutrients(s, entry({ amount: 0.5 })).kcal).toBeCloseTo(all / 8, 0);
    expect(foodUnits(f)).toEqual(['por']); expect(tileFromFood(f).units).toEqual(['por']); expect(per100Text(s, 'g')).toMatch(/^je 1 Portion: /);
    expect(f.per100!.kcal!.v).toBeCloseTo(all / 4, 0); // ältere Fassungen rechnen damit
  });
  it('alte Einträge bleiben, wenn sich das Gericht ändert; ohne Abschrift gilt das Gericht', () => {
    const d = dish([add('Brot', 100, 'g')]); const { s } = make(base, d); const e = entry({ dish: d });
    const t = make(s, dish([add('Brot', 300, 'g')])).s;
    expect(entryNutrients(t, e).kcal).toBeCloseTo(kcal('Brot', 100), 0); expect(entryNutrients(t, entry({})).kcal).toBeCloseTo(kcal('Brot', 300), 0);
    expect(entryNutrients({ foods: [] }, e).kcal).toBeCloseTo(kcal('Brot', 100), 0); // auch ohne das Gericht selbst
    expect(entryNutrients(t, entry({ dish: d, unit: 'te' })).kcal).toBeCloseTo(kcal('Brot', 100), 0); // später anders gezählt
  });
  it('geänderte Werte eines eigenen Produkts wirken im Gericht', () => {
    const s0 = putFood(base, pulver); const { s } = make(s0, dish([{ name: 'Pulver', ref: 'pulver', amount: 1, unit: 'lo' }]));
    expect(entryNutrients(s, entry({})).kcal).toBe(120); expect(entryNutrients(putFood(s, { ...pulver, per100: { kcal: { v: 300 } } }), entry({})).kcal).toBe(90);
  });
  it('fehlt ein Wert, gibt es keine Summe, und es wird gesagt, woran es liegt', () => {
    const leer: Food = { id: 'leer', name: 'Kräuter', cat: 'essen', base: 'g', created: 1 }; const d = dish([add('Brot', 100, 'g'), { name: 'Kräuter', ref: 'leer', amount: 5, unit: 'g' }]);
    const { s } = make(putFood(base, leer), d); expect(entryNutrients(s, entry({})).kcal).toBeUndefined(); expect(dishGaps(s, d)).toEqual(['Kräuter']);
    expect(dishGaps(s, dish([add('Wasser', 200, 'ml')]))).toEqual([]);
  });
  it('Mischung: Trinkmenge aus den Getränken, Werte aus allem, „Dazu“ mit Anteil geht ab', () => {
    const d = dish([{ name: 'Pulver', ref: 'pulver', amount: 1, unit: 'lo' }, add('Hafermilch', 300, 'ml')]); const { s, f } = make(putFood(base, pulver), d, 'trinken', 'gl');
    const e = entry({ cat: 'trinken', unit: 'gl', dish: d });
    expect(f.portion).toEqual({ unit: 'gl', amount: 300 }); expect(mlOf(s, e)).toBe(300); expect(mlOf(s, { ...e, amount: 0.5 })).toBe(150);
    expect(entryNutrients(s, e).kcal).toBeCloseTo(120 + kcal('Hafermilch', 300), 0);
    const half = { ...e, adds: [{ name: 'Wasser', ref: id('Wasser'), part: 50 }] }; expect(entryNutrients(s, half).kcal).toBeCloseTo((120 + kcal('Hafermilch', 300)) / 2, 0);
    expect(mlOf(s, entry({ dish: d }))).toBeNull(); // unter „Essen“ eingetragen: Milch im Gericht ist nicht getrunken
  });
  it('Gericht als „Dazu“ zerfällt ebenfalls in Zutaten', () => {
    const { s } = make(base, dish([add('Butter', 20, 'g'), add('Honig', 10, 'g')]));
    const l = partsOf(s, id('Brot'), 45, [{ name: 'Gericht', ref: 'g', amount: 2, unit: 'por' }]); expect(l.map((x) => [x.name, x.grams])).toEqual([[undefined, 45], ['Butter', 40], ['Honig', 20]]);
  });
  it('Alkohol und Koffein kommen aus den Zutaten, nicht aus dem Namen', () => {
    const wein = POOL.find((p) => p.cat === 'trinken' && /wein/i.test(p.name) && !/alkoholfrei|schorle|glüh/i.test(p.name))!; const d = dish([{ name: wein.name, ref: wein.id, amount: 200, unit: 'ml' }, add('Mineralwasser', 200, 'ml')]);
    const { s } = make(base, d, 'trinken', 'gl'); const e = entry({ name: 'Bierwein-Schnaps', cat: 'trinken', unit: 'gl', amount: 0.5, dish: d });
    const alk = fromEntry(s, e).filter((x) => x.group === 'alk'); expect(alk).toHaveLength(1); expect(alk[0]!.g).toBeCloseTo((100 * 12 * 0.8) / 100, 1);
    expect(fromEntry(s, entry({ name: 'Weinsoße', dish: dish([add('Brot', 100, 'g')]) }))).toEqual([]);
    const sauce = entry({ name: 'Soße', dish: d }); expect(fromEntry({ foods: [] }, sauce)).toEqual([]); // Wein im Gericht: nicht bestimmbar, zählt nicht (Enrico 17.12.)
    const meal = make(base, d).s; expect(fromEntry(meal, entry({}))).toEqual([]); expect(fromEntry(meal, entry({ ref: id('Brot'), name: 'Brot', unit: 'sch', adds: [{ name: 'Soße', ref: 'g', amount: 1, unit: 'por' }] }))).toEqual([]);
    expect(fromEntry({ foods: [] }, entry({ dish: dish([add('Espresso', 60, 'ml')]) })).map((y) => y.group)).toEqual(['koff']); // Koffein verfliegt nicht
    const asAdd = fromEntry(s, entry({ ref: id('Brot'), name: 'Brot', unit: 'sch', adds: [{ name: 'x', ref: 'g', amount: 1, unit: 'gl' }] })); expect(asAdd[0]!.g).toBeCloseTo((200 * 12 * 0.8) / 100, 1);
  });
  it('Zucker aus Obst im Gericht ist kein freier Zucker', () => {
    const d = dish([add('Apfel', 500, 'g'), add('Banane', 500, 'g')]); const { s } = make(base, d);
    const p = { ...s.profiles[0]!, entries: [entry({ dish: d })] }; expect(foodWeek(s, p, '2026-12-10', '2026-12-17').zucker).toBe(0);
  });
  it('Datei und Abgleich nehmen Zutaten mit, Unlesbares fällt weg', () => {
    const d = dish([{ name: 'Pulver', ref: 'pulver', amount: 1, unit: 'lo' }]); const s0 = putFood(putFood(base, pulver), { ...pulver, id: 'alt', name: 'Alt' }); const { s, f } = make(s0, dish([{ name: 'Alt', ref: 'alt', amount: 1, unit: 'lo' }]));
    const p = { ...s.profiles[0]!, tiles: [tileFromFood(f)], entries: [entry({ dish: d })] }; const file = fileOf(s, p); expect(file.foods.map((x) => x.id).sort()).toEqual(['alt', 'g', 'pulver']);
    const m = mergeSides({ profile: p, foods: file.foods, at: 1 }, { profile: { ...p, entries: [], tiles: [] }, foods: [], at: 1 }, {}); expect(m.profile.entries[0]!.dish).toEqual(d); expect(m.foods.find((x) => x.id === 'g')!.dish).toEqual(f.dish);
    expect(cleanFoods([{ ...f, dish: { parts: [{ name: 'x' }, { name: 'y', part: 20 }], makes: 1 } }])[0]!.dish).toBeUndefined(); expect(cleanFoods([{ ...f, dish: { ...f.dish, makes: 0 } }])[0]!.dish!.makes).toBe(1);
    const back = cleanState({ ...s, profiles: [{ ...p, entries: [{ ...p.entries[0], dish: 'kaputt' }] }] }).profiles[0]!.entries[0]!; expect(back.dish).toBeUndefined();
  });
  it('alle vorgeschlagenen Zutaten gibt es in der Liste, mit Werten', () => {
    expect(suggestParts('essen')).toHaveLength(9); expect(suggestParts('trinken')).toHaveLength(6);
    for (const p of [...suggestParts('essen'), ...suggestParts('trinken')]) expect([p.name, !!foodInfo({ foods: [] }, p.id)!.per100?.kcal]).toEqual([p.name, true]);
  });
  it('Text, Bericht und Tabelle nennen die Zutaten', () => {
    const d = dish([add('Brot', 400, 'g'), add('Butter', 40, 'g'), add('Honig', 1, 'lo')], 4); const { s } = make(base, d); const e = entry({ dish: d }); const p = { ...s.profiles[0]!, entries: [e] };
    expect(entryText(e, false)).toContain('1 Portion aus Brot, Butter und Honig'); expect(sections(s, p, [e.day]).find((x) => x.id === 'essen')!.rows[0]!.lines[0]).toContain('aus Brot');
    const csv = tables(s, p, [e.day], () => true).find((t) => t.name === 'Essen.csv')!.text; expect(csv).toContain('Zutaten'); expect(csv).toContain('Brot (400 g), Butter (40 g), Honig (1 Löffel) für 4 Portionen');
  });
});
