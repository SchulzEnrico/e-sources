import { describe, expect, it } from 'vitest';
import { addProfile, cleanFoods, EMPTY, foodByCode, type Food } from './data';
import { askOff, offUrl, parseOff } from './openFood';
import { fromCells, toCells } from './merge';

/** Aufbau wie in der Dokumentation der Schnittstelle v2 (Felder auf das Nötige beschränkt). Die Zahlen sind die der Dose im Testfoto. */
const can = { code: '4337256949842', status: 1, status_verbose: 'product found', product: {
  product_name: 'Pils alkoholfrei', brands: 'Turmbräu', quantity: '0,5 l', product_quantity: '500', product_quantity_unit: 'ml',
  nutriments: { 'energy-kj_100g': 88, 'energy-kcal_100g': 21, fat_100g: 0.5, 'saturated-fat_100g': 0.1, carbohydrates_100g: 4.6, sugars_100g: 1.7, proteins_100g: 0.5, salt_100g: 0.01, energy_unit: 'kJ' },
} };
const res = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status }));

describe('A371 Open Food Facts', () => {
  it('Antwort → Werte je 100 ml, Name mit Marke, Dose als Portion', () => {
    const f = parseOff(can)!;
    expect(f.name).toBe('Pils alkoholfrei (Turmbräu)');
    expect(f.base).toBe('ml');
    expect(f.values).toEqual({ kcal: { v: 21 }, fett: { v: 0.5 }, gesf: { v: 0.1 }, kh: { v: 4.6 }, zucker: { v: 1.7 }, eiweiss: { v: 0.5 }, salz: { v: 0.01 } });
    expect(f.values.ballast).toBeUndefined(); // fehlt dort → bleibt leer, nie 0
    expect(f.portion).toEqual({ amount: 500, drink: true });
  });
  it('nur kJ, Natrium statt Salz, Portion fester Lebensmittel, Unsinn bleibt leer', () => {
    const f = parseOff({ status: 1, product: { product_name_de: 'Müsli', product_name: 'Muesli', brands: 'Müsli', quantity: '500 g', serving_quantity: 45, nutriments: { energy_100g: 1674, sodium_100g: 0.2, fat_100g: -3, sugars_100g: 'viel' } } })!;
    expect(f.name).toBe('Müsli'); // Marke steckt schon im Namen
    expect(f.base).toBe('g');
    expect(f.values.kcal).toEqual({ v: 400 });
    expect(f.values.salz).toEqual({ v: 0.5 });
    expect(f.values.fett).toBeUndefined(); expect(f.values.zucker).toBeUndefined();
    expect(f.portion).toEqual({ amount: 45, drink: false });
  });
  it('nicht gefunden', async () => {
    expect(parseOff({ status: 0, status_verbose: 'product not found' })).toBeNull();
    expect(parseOff(null)).toBeNull();
    expect(await askOff('4337256949842', () => res(404, { status: 0 }))).toEqual({ ok: false, why: 'missing' });
    expect(await askOff('4337256949842', () => res(200, { status: 0 }))).toEqual({ ok: false, why: 'missing' });
    expect(await askOff('4337256949842', () => res(503, {}))).toEqual({ ok: false, why: 'error' });
    expect(await askOff('4337256949842', () => Promise.reject(new TypeError('Netz')))).toMatchObject({ ok: false });
  });
  it('geschickt wird nur die Nummer, ohne Anmeldung und Herkunft', async () => {
    let seen: [string, RequestInit | undefined] | null = null;
    const r = await askOff('4337256949842', (u, i) => { seen = [String(u), i]; return res(200, can); });
    expect(r.ok).toBe(true);
    expect(seen![0]).toBe(offUrl('4337256949842'));
    expect(seen![0]).toMatch(/^https:\/\/world\.openfoodfacts\.org\/api\/v2\/product\/4337256949842\.json\?fields=/);
    expect(seen![1]).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
  });
});

describe('A371 Strichcode am eigenen Produkt', () => {
  const food = (x: Partial<Food>): Food => ({ id: 'a', name: 'Pils', cat: 'trinken', base: 'ml', created: 1, ...x });
  it('nur gültige Codes bleiben, Gerichte haben keinen, Herkunft nur „off“', () => {
    expect(cleanFoods([food({ code: '4337256949842', from: 'off' })])[0]).toMatchObject({ code: '4337256949842', from: 'off' });
    expect(cleanFoods([food({ code: '4337256949843' })])[0]!.code).toBeUndefined();
    expect(cleanFoods([food({ code: '036000291452' })])[0]!.code).toBe('0036000291452');
    expect(cleanFoods([food({ code: '4337256949842', dish: { parts: [{ name: 'x', ref: 'y', amount: 1, unit: 'g' }], makes: 1 } })])[0]!.code).toBeUndefined();
    expect('from' in cleanFoods([food({ from: 'x' as 'off' })])[0]!).toBe(false);
    expect(cleanFoods([food({})])[0]).toEqual(food({}));
  });
  it('wiederfinden, nicht sich selbst', () => {
    const s = { foods: [food({ code: '4337256949842' }), food({ id: 'b', name: 'Brot', cat: 'essen', base: 'g' })] };
    expect(foodByCode(s, '4337256949842')?.id).toBe('a');
    expect(foodByCode(s, '4337256949842', 'a')).toBeUndefined();
    expect(foodByCode(s, '96385074')).toBeUndefined();
  });
  it('wandert im Abgleich mit', () => {
    const face = { kenn: { color: 1 }, accent: '#e4522c' };
    const p = addProfile(EMPTY, 'A', face).profiles[0]!;
    const back = fromCells(p, toCells(p, [food({ code: '4337256949842', from: 'off' })]));
    expect(back.foods[0]).toMatchObject({ code: '4337256949842', from: 'off' });
  });
});
