/** A441 (F-282, Lehren 315–316): Einträge glattziehen – Medikamente, Turmbräu, Kaffee mit Hafermilch → Oatly. */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as M from './meds';
import * as T from './tidy';
import { POOL } from './pool';
import { fromCells, toCells } from './merge';
import { sections } from './stats';

const at = Date.parse('2026-12-01T10:00:00Z');
const pool = (n: string) => POOL.find((x) => x.name === n)!.id;
const food = (id: string, name: string, x: Partial<D.Food> = {}): D.Food => ({ id, name, cat: 'trinken', base: 'ml', per100: { kcal: { v: 40 } }, portion: { unit: 'glas', amount: 200 }, created: at, ...x });
const e = (id: string, day: string, name: string, x: Partial<D.Entry> = {}): D.Entry => ({ id, day: `2026-12-${day}`, cat: 'trinken', name, unit: 'ml', amount: 500, time: '20:00', created: at, ...x });
const tile = (id: string, name: string, x: Partial<D.Tile> = {}): D.Tile => ({ id, cat: 'trinken', name, units: ['glas', 'ml'], ...x });
const state = (p: Partial<D.Profile>, foods: D.Food[] = []): D.State => D.cleanState({ v: 1, active: 'p1', look: 'dark', changed: 1, foods, profiles: [{ id: 'p1', name: 'Test', created: 1, base: { weights: [] }, tiles: [], entries: [], notes: {}, ...p }] });
const P = (s: D.State) => s.profiles[0]!;
const rows = (s: D.State) => T.rowsOf(s, P(s));
const yes = (s: D.State, f: (r: T.Row) => boolean = () => true) => Object.fromEntries(rows(s).filter((r) => r.to && f(r)).map((r) => [r.key, r.to!.key]));
const o = (id: string, day: string, name: string, x: Partial<M.Once> = {}): M.Once => ({ id, day: `2026-12-${day}`, time: '20:30', group: 'benzo', name, created: at, ...x });
const ok = { at: 1, v: M.MED_CONSENT };

describe('A441 Essen und Trinken', () => {
  const s = state({
    tiles: [tile('t1', 'Turmbräu', { ref: 'neu', was: ['alt'] }), tile('t2', 'Kaffee mit Oatly', { ref: pool('Kaffee, schwarz'), units: ['tasse', 'ml'], use: { unit: 'tasse', amount: 1, adds: [{ name: 'Oatly', ref: 'oat', part: 10 }] } })],
    entries: [e('1', '15', 'Turmbräu alt', { ref: 'alt' }), e('2', '16', 'Turmbräu Pils', { ref: 'fremd' }), e('3', '17', 'Turmbräu', { ref: 'neu' }), e('4', '18', 'Kaffee mit Hafermilch', { ref: pool('Kaffee mit Hafermilch'), unit: 'tasse', amount: 2, adds: [{ name: 'Hafermilch', ref: pool('Hafermilch'), part: 10 }] }), e('5', '18', 'Wasser', { ref: pool('Wasser') })],
  }, [food('neu', 'Turmbräu', { per100: { kcal: { v: 42 } } }), food('alt', 'Turmbräu alt', { next: 'neu' }), food('fremd', 'Turmbräu Pils', { code: '4006381333931' }), food('oat', 'Oatly')]);
  it('frühere Fassung passt sicher, ähnliche Namen werden nur vorgeschlagen, Passendes und Fremdes bleibt', () => {
    const r = rows(s); const of = (n: string) => r.find((x) => x.name === n);
    expect(of('Turmbräu alt')).toMatchObject({ sure: true, to: { name: 'Turmbräu' }, days: ['2026-12-15'] }); expect(of('Turmbräu Pils')).toMatchObject({ to: { name: 'Turmbräu' } }); expect(of('Turmbräu Pils')!.sure).toBeUndefined(); expect(of('Turmbräu')).toBeUndefined();
    expect(of('Kaffee mit Hafermilch')!.to!.name).toBe('Kaffee mit Oatly'); expect(of('Hafermilch')).toMatchObject({ kind: 'add', to: { name: 'Oatly' } }); expect(of('Wasser')!.to).toBeUndefined();
  });
  it('übernimmt Name, Kennung und „Dazu“ der Kachel; Tag, Uhrzeit und Menge bleiben', () => {
    const r = T.tidy(s, 'p1', yes(s))!; const l = P(r.state).entries; expect(l.map((x) => [x.name, x.ref, x.amount, x.day.slice(8), x.time])).toEqual([['Turmbräu', 'neu', 500, '15', '20:00'], ['Turmbräu', 'neu', 500, '16', '20:00'], ['Turmbräu', 'neu', 500, '17', '20:00'], ['Kaffee mit Oatly', pool('Kaffee, schwarz'), 2, '18', '20:00'], ['Wasser', pool('Wasser'), 500, '18', '20:00']]);
    expect(l[3]!.adds).toEqual([{ name: 'Oatly', ref: 'oat', part: 10 }]); expect(r.snap.n).toBe(3); expect(D.entryNutrients(r.state, l[0]!).kcal).toBe(210);
    expect(rows(r.state).filter((x) => x.to)).toEqual([]); expect(T.tidy(r.state, 'p1', yes(r.state))).toBeNull();
  });
  it('Früheres ist nicht mehr wählbar, auch nach Speichern und Abgleich', () => {
    const n = T.tidy(s, 'p1', yes(s))!.state; expect(D.shownFoods(n).map((f) => f.id)).toEqual(['neu', 'oat']); expect(T.isOff(P(n), pool('Kaffee mit Hafermilch'))).toBe(true); expect(T.isOff(P(n), pool('Hafermilch'))).toBe(true);
    const c = fromCells(P(s), toCells(P(n), n.foods)); expect(c.profile.off).toEqual(P(n).off); expect(c.foods.find((f) => f.id === 'fremd')!.next).toBe('neu'); expect(D.foodByCode(n, '4006381333931')).toBeUndefined();
  });
  it('was bei einer anderen Person eine Kachel ist, bleibt wählbar', () => {
    const two: D.State = { ...s, profiles: [...s.profiles, { ...P(s), id: 'p2', tiles: [tile('x', 'Turmbräu Pils', { ref: 'fremd' })], entries: [] }] }; expect(D.shownFoods(T.tidy(two, 'p1', yes(two))!.state).some((f) => f.id === 'fremd')).toBe(true);
  });
  it('zurückholen bringt den Stand davor, später Geändertes bleibt', () => {
    const r = T.tidy(s, 'p1', yes(s), 5000)!; const later = D.putEntry(r.state, 'p1', { ...P(r.state).entries[1]!, amount: 330 }); const b = T.untidy(later, r.snap, 9e15); const strip = (l: D.Entry[]) => l.map(({ changed: _, ...x }) => x);
    expect(strip(P(b).entries).filter((x) => x.id !== '2')).toEqual(strip(P(s).entries).filter((x) => x.id !== '2')); expect(P(b).entries[1]!.amount).toBe(330); expect(P(b).off).toBeUndefined(); expect(D.shownFoods(b)).toHaveLength(3);
  });
  it('Einheit, die es an der Kachel nicht gibt, wird umgerechnet oder der Eintrag bleibt', () => {
    const foods = [food('a', 'Saft alt', { portion: { unit: 'flasche', amount: 400 } }), food('b', 'Saft')]; const q = state({ tiles: [tile('t', 'Saft', { ref: 'b' })], entries: [e('1', '15', 'Saft alt', { ref: 'a', unit: 'flasche', amount: 1 }), e('2', '15', 'Saft alt', { unit: 'becher', amount: 1 })] }, foods);
    const l = P(T.tidy(q, 'p1', yes(q))!.state).entries; expect(l[0]).toMatchObject({ name: 'Saft', unit: 'glas', amount: 2 }); expect(l[1]).toMatchObject({ name: 'Saft alt', unit: 'becher' });
  });
  it('anderes Rezept an einem Tag wird nur nach einem Ja ersetzt', () => {
    const dish = (n: number): D.Dish => ({ parts: [{ name: 'Ei', ref: 'ei', unit: 'g', amount: n }], makes: 1 }); const q = state({ tiles: [tile('t', 'Omelett', { cat: 'essen', ref: 'o', units: ['por'] })], entries: [e('1', '15', 'Omelett', { cat: 'essen', ref: 'o', unit: 'por', amount: 1, dish: dish(100) })] }, [food('o', 'Omelett', { cat: 'essen', base: 'g', portion: { unit: 'por', amount: 100 }, dish: dish(150) }), food('ei', 'Ei', { cat: 'essen', base: 'g' })]);
    expect(rows(q).map((r) => [r.kind, r.sure])).toEqual([['dish', undefined]]); expect(P(T.tidy(q, 'p1', yes(q))!.state).entries[0]!.dish!.parts[0]!.amount).toBe(150);
  });
});
describe('A441 Vorschläge', () => {
  it('Wörter, Marken, Ziffern', () => {
    expect(T.likeness('Kaffee mit Hafermilch', 'Kaffee mit Oatly')).toBe(1); expect(T.likeness('Turmbräu Pils', 'Turmbräu Export')).toBeLessThan(0.2); expect(T.likeness('Turmbräu Pils', 'Turmbräu Export')).toBeGreaterThan(0); expect(T.likeness('Wasser', 'Wein')).toBe(0);
    expect(T.likeness('Vitamin B 6', 'Vitamin B 12', true)).toBe(0); expect(T.likeness('Vitamin D', 'Vitamin B12', true)).toBe(0); expect(T.likeness('Zink', 'Zinkorot', true)).toBe(1);
  });
});
describe('A441 Medikamente', () => {
  const s = state({ meds: { ok, tiles: [{ id: 'z', group: 'benzo', name: 'Zopiclon', str: '7,5 mg', dose: '1 Tablette', created: at }], list: [{ id: 'l', name: 'Zinkorot', strength: '25 mg', dose: '1', times: [], need: true, from: '2026-12-20', group: 'erg', created: at, was: [{ dose: '1', times: [], from: '2026-12-18', until: '2026-12-19' }] }],
    once: [o('1', '15', 'Zopiclon'), o('2', '16', 'Zopiclon 7.5mg', { dose: '1' }), o('3', '17', 'Zopiclon', { str: '3,75 mg' }), o('4', '18', 'Schlaf- und Beruhigungsmittel'), o('5', '19', 'Zink', { group: 'erg', dose: '2' })] } });
  it('gleicher Name ist sicher; andere Stärke, ohne Namen und ähnliche Namen fragen', () => {
    const r = rows(s); expect(r.filter((x) => x.sure).map((x) => x.name)).toEqual(['Zopiclon', 'Zopiclon 7.5mg', 'Zinkorot im Plan, ohne Stärke']); expect(r.find((x) => x.name === 'Zopiclon 3,75 mg')!.note).toBe('Eingetragen mit 3,75 mg, deine Kachel hat 7,5 mg.');
    expect(r.find((x) => x.name === 'Zink')!.to!.name).toBe('Zinkorot 25 mg'); expect(r.find((x) => x.name.startsWith('Schlaf'))!.to!.name).toBe('Zopiclon 7,5 mg');
  });
  it('danach steht jedes Mittel mit einer Stärke im Bericht; genommene Mengen bleiben', () => {
    const n = T.tidy(s, 'p1', yes(s))!; const l = M.onceOf(P(n.state)); expect(l.map((x) => [x.name, x.str, x.dose])).toEqual([['Zopiclon', '7,5 mg', '1 Tablette'], ['Zopiclon', '7,5 mg', '1 Tablette'], ['Zopiclon', '7,5 mg', '1 Tablette'], ['Zopiclon', '7,5 mg', '1 Tablette'], ['Zinkorot', '25 mg', '2']]);
    const days = Array.from({ length: 30 }, (_, i) => M.plusDays('2026-12-21', i - 29)); const f = sections({ foods: [] }, P(n.state), days, (c) => c === 'medikation')[0]!.facts!; expect(f).toHaveLength(2); expect(f[1]).toBe('Zopiclon 7,5 mg (Schlaf- und Beruhigungsmittel), 1 Tablette: an 4 von 30 Tagen');
    expect(M.onceRecentOf(P(n.state), 'benzo').map((x) => x.name)).toEqual(['Zopiclon']); expect(M.medsOf(P(n.state))[0]!.was![0]!.strength).toBe('25 mg'); expect(rows(n.state)).toEqual([]);
  });
  it('eine echte Umstellung im Plan ist nie sicher; ohne Einwilligung geschieht nichts', () => {
    const p = P(s); const m = p.meds!.list![0]!; const q = { ...s, profiles: [{ ...p, meds: { ...p.meds, list: [{ ...m, was: [{ ...m.was![0]!, strength: '50 mg' }] }] } }] }; expect(rows(q).find((x) => x.kind === 'plan')).toMatchObject({ note: expect.stringContaining('Praxis') });
    expect(rows(state({ meds: { once: [o('1', '15', 'Zopiclon')] } }))).toEqual([]);
  });
  it('umbenannt und bejaht (A439): zählt sicher zur Kachel, auch wenn die Richtung andersherum stand', () => {
    const q = state({ meds: { ok, tiles: [{ id: 'z', group: 'benzo', name: 'Zopiclon', str: '7,5 mg', created: at }], once: [o('1', '15', 'Schlaftablette')], same: [{ id: 's:zopiclon', from: 'zopiclon', was: 'Zopiclon', to: 'schlaftablette', name: 'Schlaftablette', is: 'yes', created: 5 }] } });
    const n = T.tidy(q, 'p1', yes(q, (r) => !!r.sure))!.state; expect(M.onceOf(P(n))[0]!.name).toBe('Zopiclon'); expect(P(n).meds!.same![0]!.is).toBe('no');
  });
});
describe('A441 Gewohnheiten', () => {
  const h = (id: string, name: string, x = {}) => ({ id, day: '2026-12-15', time: '20:00', group: 'alk', name, n: 2, created: at, ...x });
  it('aus „Bier“ wird die eigene Kachel; Anzahl und gewählte Größe bleiben, % vol kommt aus der Kachel', () => {
    const s = state({ habitSet: { ok: { at: 1, v: 1 }, tiles: [{ id: 'tb', group: 'alk', name: 'Turmbräu', ml: 500, vol: 4.9, set: true, from: 'bier' }] }, habits: [h('1', 'Bier', { ml: 330, vol: 5 }), h('2', 'Turmbräu', { ml: 500, vol: 5 })] } as never);
    const r = rows(s); expect(r.map((x) => [x.name, x.sure, x.to!.name])).toEqual([['Bier', undefined, 'Turmbräu'], ['Turmbräu', true, 'Turmbräu']]);
    expect(P(T.tidy(s, 'p1', yes(s))!.state).habits!.map((x) => [x.name, x.n, x.ml, x.vol])).toEqual([['Turmbräu', 2, 330, 4.9], ['Turmbräu', 2, 500, 4.9]]);
  });
});
