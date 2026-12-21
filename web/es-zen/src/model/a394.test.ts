/** A394 (F-282, Doc A390 E11): Kurve „gegessen und Bedarf“; dazu „Tage ohne Alkohol“ mit eigenem Zustand je Tag (Enrico 19.12. 12:26) */
import { describe, expect, it } from 'vitest';
import * as A from './aims';
import * as D from './data';
import * as E from './energy';
import { energyCurveOf } from './energyCurve';
import * as G from './guide';
import { POOL } from './pool';
import { parts } from '../ui/Charts';
(globalThis as unknown as { process: { env: Record<string, string> } }).process.env.TZ = 'Europe/Berlin'; // Zeiten mit Zeitzone (Lauf bei GitHub ist UTC)

const T = '2026-12-19';
const food = POOL.find((x) => x.cat === 'essen' && x.name === 'Banane') ?? POOL.find((x) => x.cat === 'essen')!;
const eat = (id: string, time: string, day = T, o: Partial<D.Entry> = {}): D.Entry => ({ id, day, cat: 'essen', name: food.name, ref: food.id, unit: food.units?.[0] ?? 'g', amount: 1, time, created: 1, ...o } as D.Entry);
const walk = (min: number, time = '09:00', day = T): D.Entry => ({ id: `w${min}${day}`, day, cat: 'bewegung', name: 'Spazieren', ref: POOL.find((x) => x.name === 'Spazieren')!.id, unit: 'min', amount: min, time, created: 1 } as D.Entry);
const base = (): D.Base => ({ birthYear: 1981, height: 180, sex: 'm', activity: 'sitzend', weights: [{ day: '2026-12-01', kg: 80 }] } as D.Base);
const make = (entries: D.Entry[], o: Partial<D.Profile> = {}) => { const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); const s = D.editProfile(s0, s0.active!, (p) => ({ ...p, base: base(), entries, ...o })); return { s, p: D.activeProfile(s)! }; };
const week = Array.from({ length: 7 }, (_, i) => D.addDays(T, i - 6));

describe('A394 E11 Kurve gegessen und Bedarf', () => {
  it('Tag: Linie steigt mit jedem Eintrag, Bedarf als Stufe mit der Bewegung', () => {
    const { s, p } = make([eat('a', '08:00'), eat('b', '13:00'), walk(45, '10:00')]);
    const c = energyCurveOf(s, p, [T], T, 15 * 60)!;
    expect(c.kind).toBe('energie'); expect(c.points).toHaveLength(2);
    expect(c.points[1]!.v).toBeCloseTo(c.points[0]!.v * 2, 5);
    const need = c.lines!.find((l) => l.soft)!; expect(need.step).toBe(true);
    expect(need.pts[0]!.v).toBe(2387); expect(need.pts.at(-1)!.v).toBe(2537); // ohne Sport, dann +150 durch Spazieren
    const eaten = c.lines!.find((l) => !l.soft)!; expect(eaten.pts[0]!.v).toBe(0); expect(eaten.pts.at(-1)!.at).toBeLessThan(0.7); // heute nur bis jetzt
    expect(c.points[1]!.text).toMatch(/Bisher .* gegessen und getrunken\. Bedarf mit der Bewegung bis dahin: 2\.537 kcal/);
    expect(c.ticks.map((t) => t.label)).toEqual(['0 Uhr', '6 Uhr', '12 Uhr', '18 Uhr', '24 Uhr']);
  });
  it('eigenes Ziel: gerade Linie; ohne Werte keine Kurve; Einträge ohne Werte genannt', () => {
    const own = make([eat('a', '08:00')], { energy: { own: 2200 } });
    const l = energyCurveOf(own.s, own.p, [T], '2026-12-20')!.lines!.find((x) => x.soft)!;
    expect(new Set(l.pts.map((q) => q.v))).toEqual(new Set([2200])); expect(l.name).toBe('dein Ziel');
    const none = make([eat('x', '08:00', T, { name: 'Omas Eintopf', ref: undefined, unit: 'Portion' })]);
    expect(energyCurveOf(none.s, none.p, [T], T)).toBeNull();
    const mix = make([eat('a', '08:00'), eat('x', '09:00', T, { name: 'Omas Eintopf', ref: undefined, unit: 'Portion' })]);
    expect(energyCurveOf(mix.s, mix.p, [T], T)!.sub).toMatch(/1 Eintrag ohne Werte zählen nicht mit/);
  });
  it('Woche: Punkt je Tag mit Werten, Lücke ohne Werte, Bedarf je Tag', () => {
    const { s, p } = make([eat('a', '08:00', week[0]), eat('b', '08:00', week[3]), walk(45, '10:00', week[3])]);
    const c = energyCurveOf(s, p, week, T)!;
    expect(c.points.map((q) => q.day)).toEqual([week[0], week[3]]);
    const need = c.lines![0]!; expect(need.pts).toHaveLength(7); expect(need.pts[3]!.v).toBe(2537); expect(need.pts[0]!.v).toBe(2387);
    expect(c.hint).toMatch(/Tage ohne Werte bleiben leer/);
  });
  it('nie in der Ausnahmesituation, nicht beim Rad „Anzahl“, nicht ohne sichtbare Nährwerte', () => {
    const e = [eat('a', '08:00')];
    const halt = make(e, { energy: { halt: T } }); expect(energyCurveOf(halt.s, halt.p, [T], T)).toBeNull();
    const count = make(e, { energy: { count: true } }); expect(energyCurveOf(count.s, count.p, [T], T)).toBeNull();
    const off = make(e, { numbers: false }); expect(energyCurveOf(off.s, off.p, [T], T)).toBeNull();
    expect(E.inHalt(halt.p, T)).toBe(true);
  });
  it('Linien: Lücke bei null, Stufen waagerecht dann senkrecht', () => {
    const y = (v: number) => v;
    expect(parts({ name: 'x', pts: [{ at: 0, v: 1 }, { at: 0.5, v: null }, { at: 1, v: 2 }] }, y)).toEqual(['0,1 0,1', '100,2 100,2']);
    expect(parts({ name: 'x', step: true, pts: [{ at: 0, v: 1 }, { at: 0.5, v: 3 }] }, y)).toEqual(['0,1 50,1 50,3']);
  });
  it('Hilfe kennt die Kurve, Körperwerte-Kurve bleibt eigenes Thema', async () => {
    expect(G.TOPICS.find((t) => t.id === 'ov-energy')?.at).toBe('.chart--energy');
    expect(G.TOPICS.find((t) => t.id === 'ov-curve')?.at).toBe('.chart--time:not(.chart--energy)');
    const ui = (await import('./energyCurve.ts?raw')).default.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(ui).not.toMatch(/übrig|verdient|zu viel/);
  });
});

describe('A394 Tage ohne Alkohol: Zustand je Tag', () => {
  it('heute zählt erst ab morgen; Tag ohne Eintrag zählt als ohne Alkohol (Enrico 12:39), aber erst ab dem ersten Tag mit ES-zen', () => {
    const { s, p } = make([eat('a', '08:00', '2026-12-15'), eat('b', '08:00', '2026-12-18')]);
    expect(A.freeDayOf(s, p, T, T)).toBe('heute');
    expect(A.freeDayOf(s, p, '2026-12-18', T)).toBe('frei');
    expect(A.freeDayOf(s, p, '2026-12-16', T)).toBe('frei');
    expect(A.freeDayOf(s, p, '2026-12-10', T)).toBe('leer');
    expect(A.FREE_WORD.heute).toMatch(/zählt erst ab morgen/); expect(A.FREE_WORD.leer).toMatch(/zählt nicht/);
  });
  it('Leiste zeigt die Zustände und die Wochentage', async () => {
    const ui = (await import('../ui/Aims.tsx?raw')).default;
    const strip = (await import('../ui/Strip.tsx?raw')).default; // A446: Leiste als eigener Baustein
    expect(ui).toContain('A.freeDayOf'); expect(strip).toContain('aimday__names'); expect(ui).toContain('Heute zählt erst ab morgen');
  });
});

import * as W from './workoutRead';
describe('A394 E12 Workouts aus Health', () => {
  it('Art deutsch oder englisch, Dauer in vielen Formen, Zeit mit Zeitzone', () => {
    const t = 'ES-zen Werte\nHerzfrequenz; 72; 2026-12-19T07:00:00+01:00\nWorkout; Outdoor Run; 1834; 2026-12-19T07:30:00+01:00\nWorkout; Funktionelles Krafttraining; 0:45:10; 2026-12-18T18:00:00+01:00\nWorkout; Traditional Strength Training; 40 min; 2026-12-17T18:00:00+01:00\nWorkout; Tai Chi; 30 min; 2026-12-16T09:00:00+01:00\nSchritte; 8.432; 2026-12-18\nWorkout; Laufen; 30 min; 2027-01-02T07:00:00+01:00';
    const { moves, steps } = W.readWorkouts(t, T);
    expect(moves.map((m) => [m.name, m.min, m.day, m.time])).toEqual([
      ['Tai Chi', 30, '2026-12-16', '09:00'], ['Krafttraining', 40, '2026-12-17', '18:00'], ['Functional Training', 45, '2026-12-18', '18:00'], ['Laufen', 31, T, '07:30']]);
    expect(moves.find((m) => m.name === 'Laufen')!.ref).toBeTruthy();
    expect(E.metOf({ name: 'Tai Chi', ref: undefined })).toBeNull(); // kein Compendium-Wert: zählt nicht, wie von Hand
    expect(steps).toEqual([{ n: 8432, day: '2026-12-18', line: 'Schritte; 8.432; 2026-12-18' }]);
    expect(W.stepsText(steps)).toMatch(/zählen nicht extra/);
  });
  it('Dauer: Sekunden, Minuten, Stunden, Uhr; Unmögliches fällt weg', () => {
    expect(W.minutesIn('1800')).toBe(30); expect(W.minutesIn('32 min 14 s')).toBe(32); expect(W.minutesIn('1 h 5 min')).toBe(65);
    expect(W.minutesIn('1:05')).toBe(65); expect(W.minutesIn('20')).toBeUndefined(); expect(W.minutesIn('30 Std')).toBeUndefined();
  });
  it('schon eingetragen: gleiche Art am Tag, Beginn höchstens 30 Min. auseinander', () => {
    const w = W.readWorkouts('Workout; Running; 30 min; 2026-12-19T07:30:00+01:00', T).moves[0]! as W.Workout & { day: string };
    const lauf = (time: string): D.Entry => ({ id: time, day: T, cat: 'bewegung', name: 'Laufen', ref: w.ref, unit: 'min', amount: 28, time, created: 1 } as D.Entry);
    expect(W.workoutKnown([lauf('07:45')], w)).toBe(true); expect(W.workoutKnown([lauf('12:00')], w)).toBe(false);
    expect(W.workoutKnown([lauf('')], w)).toBe(true); // ohne Uhrzeit: fast gleiche Dauer
  });
  it('übernommenes Workout zählt mit MET beim Bedarf', () => {
    const w = W.readWorkouts('Workout; Running; 30 min; 2026-12-19T07:30:00+01:00', T).moves[0]!;
    const { p } = make([{ id: 'x', day: T, cat: 'bewegung', name: w.name, ref: w.ref, unit: 'min', amount: w.min, time: w.time!, created: 1 } as D.Entry]);
    const n = E.needOf(p, T); expect(E.isNeed(n) && n.moves[0]).toMatchObject({ name: 'Laufen', met: 8, time: '07:30' });
  });
});
