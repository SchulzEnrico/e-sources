/** A445 (F-282, Lehre 325): Nach „Endgültig löschen“ bleibt von einem Profil nichts auf dem Gerät. */
import { beforeEach, describe, expect, it } from 'vitest';
import * as DD from './data';
import { forgetProfile, sweepOld } from './forget';
import { keep, toMemory } from './keep';
import * as ST from './stats';
import * as T from './training';

const put = (k: string, v: unknown) => keep.set(k, JSON.stringify(v)); const get = (k: string) => JSON.parse(keep.get(k) ?? 'null') as unknown;
const D = 'esource.zen.draft.v1', S = 'esource.zen.tidy.v1', L = 'esource.zen.tidyleft.v1', B = 'esource.zen.sync.backup';
beforeEach(() => { toMemory(); put(D, { 'calc:a': '{}', 'calc:b': '{}', 'n:a:2026-12-21': 'x', 'e:7': 'y' }); put(S, { pid: 'a', entries: [] }); put(L, { a: ['k'], b: ['k'] }); put(B, { pid: 'a', profile: {} }); });

describe('A445 Reste gelöschter Profile', () => {
  it('Löschen nimmt Berechnung, Notizen, „Stand davor“, „So lassen“ und die Sicherung des Abgleichs mit, andere Profile bleiben', () => {
    forgetProfile('a'); expect(get(D)).toEqual({ 'calc:b': '{}', 'e:7': 'y' }); expect(get(S)).toBeNull(); expect(get(L)).toEqual({ b: ['k'] }); expect(get(B)).toBeNull();
  });
  it('ein anderes Profil löschen lässt alles von „a“ stehen', () => { forgetProfile('b'); expect(get(B)).toMatchObject({ pid: 'a' }); expect(get(S)).toMatchObject({ pid: 'a' }); expect(get(L)).toEqual({ a: ['k'] }); });
  it('beim Start fällt nur weg, was zu keinem Profil gehört; ohne Profile geschieht nichts', () => {
    sweepOld([]); expect(get(B)).not.toBeNull(); sweepOld(['b']); expect(get(D)).toEqual({ 'calc:b': '{}', 'e:7': 'y' }); expect(get(B)).toBeNull(); sweepOld(['b']); expect(get(L)).toEqual({ b: ['k'] });
  });
});

describe('A445 Kurve je Übung (Enrico 21.12. 14:55, Sit-Ups)', () => {
  const plan = (name: string, ex: T.Exercise[]): T.Plan => ({ ...T.newPlan(name), ex });
  const a = T.newEx('Sit-Ups'), r = T.newEx('Sit-Ups reverse'), old = T.newEx('SitUps'), sek = T.newEx('sit ups', 'sek');
  const p1 = plan('Neu', [a, r]), p2 = plan('Alt', [old]), p3 = plan('Zeit', [sek]);
  const s = (day: string, p: T.Plan, e: T.Exercise, v: number): T.Session => ({ id: DD.newId(), day, plan: p.id, planName: p.name, done: [T.doneOf(e, [v])!], created: 1 });
  let p = DD.cleanProfile({ id: 'p', name: 'Test', created: 1, base: { weights: [] }, tiles: [], entries: [], notes: {} })!;
  for (const x of [p1, p2, p3]) p = T.putPlan(p, x);
  for (const x of [s('2026-12-05', p2, old, 20), s('2026-12-12', p3, sek, 40), s('2026-12-13', p1, r, 12), s('2026-12-20', p1, a, 30)]) p = T.putSession(p, x);
  it('zählt dieselbe Übung aus einem anderen Plan und in anderer Schreibweise mit', () => { expect(T.pointsOf(p, a.id, undefined, 'Sit-Ups').map((x) => [x.day, x.v])).toEqual([['2026-12-05', 20], ['2026-12-20', 30]]); });
  it('eine andere Übung oder eine andere Zählart bleibt getrennt', () => { expect(T.pointsOf(p, r.id, undefined, r.name).map((x) => x.v)).toEqual([12]); expect(T.pointsOf(p, sek.id, undefined, sek.name).map((x) => x.v)).toEqual([40]); });
  it('ohne Namen zählt wie bisher nur die Kennung', () => { expect(T.pointsOf(p, a.id)).toHaveLength(1); expect(T.exKey('Sit-Ups')).toBe(T.exKey('sit ups')); });
});

describe('A445 Diagramme in Monat und Jahr (Enrico 21.12. 14:59)', () => {
  const T0 = '2026-12-21'; const span = (n: number) => Array.from({ length: n }, (_, i) => DD.addDays(T0, i - n + 1)); const val = (n: number, f: (back: number) => number | null) => Array.from({ length: n }, (_, i) => f(n - 1 - i));
  it('vier Tage am Ende eines Monats: eine Woche statt 30 Spalten, und das steht dabei', () => {
    const d = span(30); const c = ST.viewCols(d, [val(30, (b) => (b < 4 ? 2 : null))]); expect(c).toHaveLength(7); expect(c[0]!.at).toEqual([23]); expect(ST.cutText(c, d)).toBe('15.12. bis 21.12., davor nichts eingetragen'); expect(ST.perCol(c, val(30, (b) => (b < 4 ? b + 1 : null)))).toEqual([null, null, null, 4, 3, 2, 1]);
  });
  it('dasselbe gilt im Jahr; 100 Tage werden Wochen, ein ganzes Jahr Monate', () => {
    const d = span(365); expect(ST.viewCols(d, [val(365, (b) => (b < 4 ? 1 : null))])).toHaveLength(7);
    const w = ST.viewCols(d, [val(365, (b) => (b < 100 ? 1 : null))]); expect(ST.unitOfCols(w)).toBe('Woche'); expect(w.flatMap((x) => x.at)).toHaveLength(100); expect(w.length).toBeLessThanOrEqual(16);
    const m = ST.viewCols(d, [val(365, () => 1)]); expect(ST.unitOfCols(m)).toBe('Monat'); expect(m.flatMap((x) => x.at)).toHaveLength(365); expect(ST.cutText(m, d)).toBe('');
  });
  it('ohne Einträge und bei einem einzelnen Tag bleibt alles wie gehabt', () => { expect(ST.viewCols(span(30), [val(30, () => null)])).toHaveLength(30); expect(ST.viewCols(span(1), [[3]])).toHaveLength(1); });
  it('Befinden je Woche oder Monat zählt die Tage, nicht nur den stärksten', () => { const d = span(100); const v = val(100, (b) => (b < 3 ? 3 : b === 99 ? 1 : null)); const c = ST.viewCols(d, [v]); const x = ST.dotSums(c, [{ name: 'nervös', values: v }])[0]!; expect(x.days.at(-1)).toBe(1); expect(x.days.at(-2)).toBe(2); expect(x.days[0]).toBe(1); expect(x.top.at(-1)).toBe(3); });
  it('die Achse nennt immer den ersten und den letzten Tag', () => { expect(ST.tickAt(30)).toEqual([0, 10, 19, 29]); expect(ST.tickAt(1)).toEqual([0]); expect(ST.tickAt(7)).toEqual([0, 2, 4, 6]); });
});
