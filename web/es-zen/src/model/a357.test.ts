/** A357: Nährwerte aus der Schweizer Nährwertdatenbank, Anteile in Mischgetränken, Anzeige in den Listen */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import { POOL } from './pool';
import raw from './poolValues.json';
import { catsFor } from './stats';

const item = (n: string) => POOL.find((p) => p.name === n)!;
const st = { foods: [] as D.Food[] };
const entry = (name: string, x: Partial<D.Entry>): D.Entry => ({ id: 'e', day: '2026-12-17', cat: item(name).cat, name, ref: item(name).id, unit: 'ta', amount: 1, time: '04:42', created: 1, ...x });

describe('A357 ES-zen: Nährwerte', () => {
  it('jede Zeile hat Quelle und acht Werte; Teile sind nie größer als das Ganze', () => {
    for (const [n, r] of Object.entries(raw as Record<string, (string | number)[]>)) {
      expect(r, n).toHaveLength(9); expect(typeof r[0], n).toBe('string');
      const v = r.slice(1).map((x) => (typeof x === 'string' ? Number(x.replace('<', '')) : x)); expect(v.every((x) => Number.isFinite(x) && x >= 0), n).toBe(true);
      expect(v[2]!, n).toBeLessThanOrEqual(v[1]! + 0.1); expect(v[4]!, n).toBeLessThanOrEqual(v[3]! + 0.1); expect(v[0]!, n).toBeLessThanOrEqual(900);
    }
  });
  it('Banane: Menge, Zeile in der Auswahl, Quelle', () => {
    expect(D.entryNutrients(st, entry('Banane', { unit: 'g', amount: 100 })).kcal).toBe(90);
    expect(D.per100Text(st, item('Banane').id).replace(/\u00a0/g, ' ')).toBe('je 100 g: 90 kcal · Fett 0,2 g · Kohlenhydrate 20 g · Eiweiß 1,1 g');
    expect(D.sourceOf(item('Banane').id)).toBe('Banane, roh'); expect(D.per100Text(st, item('Skyr').id)).toBe('');
  });
  it('Kaffee mit Hafermilch: ohne Anteil keine Zahl, mit Anteil gerechnet und in ml gezeigt', () => {
    const open = entry('Kaffee mit Hafermilch', {}); expect(D.mixOpen(open)).toBe(true); expect(D.entryNutrients(st, open)).toEqual({});
    const milk = { name: 'Hafermilch', ref: item('Hafermilch').id, part: 40 }; const set = { ...open, adds: [milk] };
    expect(D.mixOpen(set)).toBe(false); expect(D.gramsOf(st, set)).toBe(180);
    expect(Math.round(D.entryNutrients(st, set).kcal!)).toBe(Math.round(0.72 * 49 + 1.08 * 2)); // 72 ml Hafermilch, 108 ml Kaffee
    expect(D.addsText(set.adds, 180)).toBe('mit knapp der Hälfte Hafermilch (etwa 70 ml)'); expect(D.addsText(set.adds)).toBe('mit knapp der Hälfte Hafermilch');
    expect(D.mixOpen({ ...open, adds: [{ name: 'Zucker', ref: item('Zucker').id, amount: 1, unit: 'lo' }] })).toBe(true);
    expect(D.mixedOf(item('Brot').id)).toBeNull(); expect(D.mixedOf(undefined)).toBeNull();
  });
  it('Anzeige: ab Werk an, abschaltbar', () => {
    const p = D.addProfile(D.EMPTY, 'A', { kenn: {}, accent: D.ACCENT_DEFAULT }).profiles[0]!;
    expect(D.showsNumbers(p)).toBe(true); expect(catsFor(p).some((c) => c.id === 'naehr')).toBe(true);
    expect(D.showsNumbers({ numbers: false })).toBe(false); expect(catsFor({ ...p, numbers: false }).some((c) => c.id === 'naehr')).toBe(false);
  });
});
