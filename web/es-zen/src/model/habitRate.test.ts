import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as R from './habitRate';
import * as H from './habits';
import { POOL } from './pool';

const T = '2026-12-17'; const ago = (n: number) => D.addDays(T, -n); let i = 0;
const h = (group: H.GroupId, day = T, o: Partial<H.Habit> = {}): H.Habit => ({ id: `h${++i}`, day, time: '20:00', group, name: 'x', created: ++i, ...o });
const bier = (day = T, n = 1) => h('alk', day, { ml: 330, vol: 5, n });
const S = { foods: [] as D.Food[] };
const prof = (habits: H.Habit[], entries: D.Entry[] = [], o: Partial<D.Profile> = {}) => ({ ...D.activeProfile(D.addProfile(D.EMPTY, 'P', { kenn: { color: 2 }, accent: '#e4522c' }))!, habits, entries, habitSet: { ok: { at: 1, v: H.CONSENT } }, ...o }) as D.Profile;
const rate = (p: D.Profile, g: H.GroupId, day = T) => R.rateOf(p, R.usesOf(S, p), g, day);
const drink = (name: string, o: Partial<D.Entry> = {}): D.Entry => { const x = POOL.find((y) => y.name === name)!; return { id: `e${++i}`, day: T, cat: 'trinken', name, ref: x.id, unit: x.units[0]!, amount: 1, time: '18:00', created: ++i, ...o }; };

describe('Gewohnheiten zählen', () => {
  it('Bier 0,33 l sind rund 13 g; Stufen der DGE an ihren Grenzen', () => {
    expect(R.grams(330, 5)).toBeCloseTo(13.2); expect(rate(prof([bier(T, 2)]), 'alk')).toMatchObject({ level: 0, word: 'risikoarm' });
    expect(rate(prof([bier(), bier(ago(2)), bier(ago(6))]), 'alk')!.word).toBe('moderates Risiko'); expect(rate(prof([h('alk', T, { ml: 675, vol: 5, n: 1 })]), 'alk')!.level).toBe(2);
    expect(rate(prof([h('alk', T, { ml: 2025, vol: 5, n: 1 })]), 'alk')!.word).toBe('moderates Risiko'); const high = rate(prof([bier(T, 7)]), 'alk')!; expect(high.word).toBe('riskant'); expect(high.text).toMatch(/nicht plötzlich auf.*ärztlicher Begleitung.*112/);
    expect(rate(prof([bier(ago(7), 9)]), 'alk')).toBeNull(); // Woche vorbei
  });
  it('nie Lob, nie „noch übrig“, immer „weniger ist besser“', () => { for (const n of [1, 3]) { const t = rate(prof([bier(T, n)]), 'alk')!.text; expect(t).toContain(R.LESS); expect(t).not.toMatch(/übrig|gut|super|darfst|noch \d/i); } });
  it('aus „Trinken“ zählt mit, Alkoholfreies nicht; Koffein geschätzt; ohne Einwilligung nichts', () => {
    const p = prof([], [drink('Bier'), drink('Alkoholfreies Bier'), drink('Malzbier'), drink('Kaffee, schwarz', { unit: 'ml', amount: 200 }), drink('Kaffee, koffeinfrei'), drink('Wasser')]); const l = R.usesOf(S, p);
    expect(l.filter((x) => x.group === 'alk').map((x) => Math.round(x.g!))).toEqual([13]); expect(l.filter((x) => x.group === 'koff').map((x) => Math.round(x.mg!))).toEqual([90]); expect(R.usesOf(S, { ...p, habitSet: undefined })).toEqual([]);
    const schuss = R.fromEntry(S, drink('Kaffee, schwarz', { adds: [{ name: 'Rum', amount: 20, unit: 'ml' }] })); expect(schuss.find((x) => x.group === 'alk')!.g).toBeCloseTo(6.08); expect(R.volOf('Weintraubensaft')).toBe(0); expect(R.volOf('Rotwein')).toBe(12);
  });
  it('Koffein: über 400 mg am Tag oder 200 mg innerhalb einer Stunde', () => {
    const k = (time: string, mg: number) => h('koff', T, { time, mg, n: 1 }); expect(rate(prof([k('08:00', 100), k('12:00', 100)]), 'koff')!.level).toBe(0); expect(rate(prof([k('08:00', 120), k('08:40', 120)]), 'koff')!.text).toContain('auf einmal'); expect(rate(prof([8, 10, 12, 14, 16].map((x) => k(`${String(x).padStart(2, '0')}:00`, 100))), 'koff')!.text).toContain('Über 400 mg am Tag');
  });
  it('Medikamente: Tage im Monat bzw. am Stück; Verordnetes wird nie eingeordnet', () => {
    const run = (g: H.GroupId, n: number, o = {}) => prof(Array.from({ length: n }, (_, d) => h(g, ago(d), o)));
    expect([14, 15].map((n) => rate(run('schmerz', n), 'schmerz')!.level)).toEqual([0, 1]); expect([9, 10].map((n) => rate(run('kombi', n), 'kombi')!.level)).toEqual([0, 1]); expect(rate(run('opi', 90), 'opi')).toMatchObject({ level: 2 }); expect(rate(run('opi', 90), 'opi')!.text).toContain('nicht plötzlich');
    expect([7, 8].map((n) => rate(run('nase', n), 'nase')!.level)).toEqual([0, 1]); expect([13, 14].map((n) => rate(run('benzo', n), 'benzo')!.level)).toEqual([0, 2]);
    const rx = rate(run('benzo', 40, { rx: true }), 'benzo')!; expect(rx).toEqual({ level: 0, word: '', text: `Ärztlich verordnet: ${R.ASK}` }); expect(R.hintsOf(run('benzo', 40, { rx: true }), R.usesOf(S, run('benzo', 40, { rx: true })), T)).toEqual([]);
    expect(rate(run('droge', 3), 'droge')!.text).not.toMatch(/\d/);
  });
  it('unter 19 und bei abgeschalteter Einordnung keine Stufen', () => { expect(rate(prof([bier(T, 9)], [], { base: { weights: [], birthYear: new Date().getFullYear() - 17 } }), 'alk')!.word).toBe(''); const p = prof([bier(T, 9)], [], { habitSet: { ok: { at: 1, v: 1 }, plain: true } }); expect(rate(p, 'alk')).toBeNull(); expect(R.hintsOf(p, R.usesOf(S, p), T)).toEqual([]); });
});
describe('Warnung beim Mischen', () => {
  it('gleicher Tag und Vortag, auch Verordnetes und Bier aus „Trinken“, auch bei abgeschalteter Einordnung', () => {
    const m = (p: D.Profile, day = T, add?: Parameters<typeof R.mixOf>[2]) => R.mixOf(R.usesOf(S, p), day, add);
    expect(m(prof([h('benzo', ago(1), { rx: true })], [drink('Bier')], { habitSet: { ok: { at: 1, v: 1 }, plain: true } }))).toEqual({ names: ['Alkohol', 'Schlaf- und Beruhigungsmittel'], rx: true }); expect(m(prof([h('opi'), h('ghb')]))!.names).toEqual(['Opioide', 'GHB oder GBL']);
    expect(m(prof([h('benzo', ago(2)), bier()]))).toBeNull(); expect(m(prof([bier(), bier()]))).toBeNull(); expect(m(prof([bier(), h('schmerz')]))).toBeNull();
    expect(m(prof([h('benzo')]), T, { group: 'alk' })).not.toBeNull(); expect(m(prof([h('benzo')]), ago(1), { group: 'alk' })).not.toBeNull(); expect(m(prof([h('benzo')]), T, { group: 'nik' })).toBeNull();
    expect(m(prof([bier(ago(1)), h('benzo', ago(1))]))).toBeNull(); // heute steht keins davon
  });
});
describe('Frühe Hinweise', () => {
  const hints = (p: D.Profile, day = T) => R.hintsOf(p, R.usesOf(S, p), day); const read = (p: D.Profile, day = T): D.Profile => ({ ...p, habitSet: { ...p.habitSet, seen: R.ack(p, hints(p, day)[0]!, day) } });
  it('je Stufe einmal, unter dem auslösenden Eintrag; höher meldet sich neu, zurück nicht', () => {
    let p = prof([bier(ago(1), 2), bier(T, 1)]); const l = hints(p); expect(l).toHaveLength(1); expect(l[0]).toMatchObject({ key: 'alk:2', at: p.habits![1]!.id }); p = read(p); expect(hints(p)).toEqual([]);
    const q = { ...p, habits: [...p.habits!, bier(T, 5)] }; expect(hints(q)[0]!.key).toBe('alk:3'); const r = read(q); expect(hints({ ...r, habits: p.habits })).toEqual([]); expect(hints(prof([bier()]))).toEqual([]);
  });
  it('nach einer ruhigen Zeit ist dieselbe Stufe wieder neu, durchgehend nicht', () => {
    const p = read(prof([bier(ago(20), 3)]), ago(20)); expect(hints({ ...p, habits: [...p.habits!, bier(T, 3)] })[0]!.key).toBe('alk:2');
    const all = Array.from({ length: 10 }, (_, d) => h('alk', ago(d), { ml: 330, vol: 3, n: 1 })); const q = read(prof(all), ago(3)); expect(hints(q).filter((x) => x.key.startsWith('alk'))).toEqual([]);
  });
  it('öfter als sonst: nur mit vier Wochen Vorlauf', () => {
    const now = [0, 2, 4].map((d) => h('nik', ago(d), { n: 1 })); expect(hints(prof(now))).toEqual([]); const p = prof([h('nik', ago(34), { n: 1 }), ...now]); expect(hints(p)[0]!.key).toBe('mehr:nik'); expect(hints(read(p))).toEqual([]);
    const always = Array.from({ length: 40 }, (_, d) => h('nik', ago(d), { n: 1 })); expect(hints(prof(always))).toEqual([]);
  });
});
