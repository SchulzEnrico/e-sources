/** A390 (Enrico 19.12. 10:34): Alkoholfreies (bis 0,5 % vol) bricht den Tag ohne Alkohol nicht – „Dann würde da ja auch Apfelsaft zuzählen“ */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as R from './habitRate';
import * as H from './habits';
import * as M from './meds';
import { have } from './aims';
import { tables } from './table';

const T = '2026-12-18';
const lt: D.Food = { id: 'f1', name: 'Bier alkoholfrei', cat: 'trinken', base: 'ml', portion: { unit: 'flasche', amount: 500 }, vol: { v: 0.5, lt: true }, created: 1 };
const eq: D.Food = { id: 'f2', name: 'Weizen alkoholfrei', cat: 'trinken', base: 'ml', vol: { v: 0.5 }, created: 1 };
const S = { foods: [lt, eq] };
let i = 0;
const drink = (name: string, o: Partial<D.Entry> = {}): D.Entry => ({ id: `e${++i}`, day: T, time: '18:00', cat: 'trinken', name, amount: 500, unit: 'ml', created: i, ...o } as D.Entry);
const prof = (entries: D.Entry[], habits: H.Habit[] = [], o: Partial<D.Profile> = {}) => ({ ...D.activeProfile(D.addProfile(D.EMPTY, 'P', { kenn: { color: 2 }, accent: '#e4522c' }))!, entries, habits, habitSet: { ok: { at: 1, v: H.CONSENT }, free: 2 }, ...o }) as D.Profile;

describe('A390 alkoholfrei bis 0,5 % vol', () => {
  it('alkoholfreies Bier mit „< 0,5“ oder 0,5 % vol und Apfelsaft zählen nicht als Alkohol', () => {
    const p = prof([drink('Bier alkoholfrei', { ref: 'f1' }), drink('Weizen alkoholfrei', { ref: 'f2' }), drink('Apfelsaft')]);
    expect(R.usesOf(S, p).filter((x) => x.group === 'alk')).toEqual([]);
    expect(have(S, p, T, 'frei', D.addDays(T, 1))).toBe(1); // der Tag zählt als Tag ohne Alkohol
  });
  it('ein normales Bier am selben Tag zählt weiter', () => {
    const p = prof([drink('Bier alkoholfrei', { ref: 'f1' }), drink('Pils')]);
    const alk = R.usesOf(S, p).filter((x) => x.group === 'alk');
    expect(alk.map((x) => Math.round(x.g!))).toEqual([20]);
    expect(have(S, p, T, 'frei', D.addDays(T, 1))).toBe(0);
  });
  it('Gewohnheit mit 0,5 % vol zählt nicht, mit 0,6 schon', () => {
    const h = (vol: number): H.Habit => ({ id: `h${++i}`, day: T, time: '20:00', group: 'alk', name: 'Bier', ml: 330, vol, n: 1, created: i });
    expect(R.usesOf(S, prof([], [h(0.5)]))).toEqual([]);
    expect(R.usesOf(S, prof([], [h(0.6)])).length).toBe(1);
  });
  it('A526: die Warnung beim Mischen lässt Alkoholfreies aus, ein normales Bier bleibt drin', () => {
    const benzo: H.Habit = { id: 'b', day: T, time: '21:00', group: 'benzo', name: 'x', rx: true, created: 1 };
    const p = prof([drink('Bier alkoholfrei', { ref: 'f1' })], [benzo]);
    expect(R.mixOf(R.mixUses(S, p), T)).toBeNull();
    const med = M.agreeMeds(p); // auch mit der Einwilligung für Medikamente
    expect(R.mixOf(R.mixUses(S, med), T)).toBeNull();
    expect(R.mixOf(R.mixUses(S, prof([drink('Bier alkoholfrei', { ref: 'f1' }), drink('Pils')], [benzo])), T)!.names).toContain('Alkohol');
    const h = (vol?: number): H.Habit => ({ id: 'hb', day: T, time: '20:00', group: 'alk', name: 'Bier', ml: 330, ...(vol === undefined ? {} : { vol }), n: 1, created: 9 });
    expect(R.mixOf(R.mixUses(S, prof([], [benzo, h(0.5)])), T)).toBeNull();
    for (const v of [0.6, 5, undefined]) expect(R.mixOf(R.mixUses(S, prof([], [benzo, h(v)])), T)!.names).toContain('Alkohol'); // ohne Angabe lieber warnen
  });
  it('nicht in den Tabellen, ein normales Bier schon', () => {
    const p = prof([drink('Bier alkoholfrei', { ref: 'f1' }), drink('Pils')]);
    const all = tables(S, p, [T], () => true).map((x) => x.text).join('\n');
    expect(all).toMatch(/Pils/); expect(all).not.toMatch(/Bier alkoholfrei[^\n]*;ja/);
  });
});
