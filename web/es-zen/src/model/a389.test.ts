/** A389 (Enrico 19.12. 08:54 und 10:08): Kurve je Körperwert im Überblick – jede Messung an ihrer Uhrzeit, auch wenn alle an einem Tag liegen */
import { describe, expect, it } from 'vitest';
import { PAD, curvesOf, pointText, spanOf, ticksOf } from './vitalCurve';
import type { Vital } from './vitals';
import charts from '../ui/Charts.tsx?raw';
import over from '../ui/Overview.tsx?raw';
import * as G from './guide';

const T = '2026-12-19';
const week = ['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', T];
let id = 0;
const v = (time: string, n: number, more: Partial<Vital> = {}): Vital => ({ id: `v${++id}`, day: T, time, kind: 'puls', v: n, created: id, ...more });
// Enricos Werte vom 19.12. (Bildschirmfoto 10:07)
const enrico = [['07:33', 101], ['07:36', 105], ['07:44', 105], ['07:48', 104], ['07:50', 104], ['08:00', 100], ['08:05', 99], ['08:08', 100], ['08:10', 104], ['08:15', 106]].map(([t, n]) => v(t as string, n as number));

describe('A389 Kurve je Körperwert', () => {
  it('zeigt Enricos 10 Werte von einem Morgen in der Woche als Kurve über 07:33 bis 08:15', () => {
    const [c, ...rest] = curvesOf({ vitals: enrico }, week);
    expect(rest).toEqual([]);
    expect(c!.points.map((x) => x.v)).toEqual([101, 105, 105, 104, 104, 100, 99, 100, 104, 106]);
    expect(c!.points[0]!.at).toBeCloseTo(PAD); expect(c!.points.at(-1)!.at).toBeCloseTo(1 - PAD);
    expect(c!.points[5]!.at).toBeCloseTo(PAD + (27 / 42) * (1 - 2 * PAD));
    expect(spanOf(c!)).toBe('Sa., 19.12., 07:33 bis 08:15');
    expect(c!.ticks.map((t) => t.label)).toEqual(['07:45', '08:00', '08:15']);
    expect(c!.points.every((x) => !x.rest)).toBe(true); // ohne Angabe „in Ruhe“ → leerer Punkt
  });
  it('braucht zwei Messungen, achtet auf den gewählten Zeitraum und die abgewählten Körperwerte', () => {
    expect(curvesOf({ vitals: [enrico[0]!] }, week)).toEqual([]);
    expect(curvesOf({ vitals: enrico }, ['2026-12-18'])).toEqual([]);
    expect(curvesOf({ vitals: enrico }, week, (k) => k !== 'puls')).toEqual([]);
  });
  it('Blutdruck mit zwei Linien, in Ruhe als voller Punkt, Blutzucker in mmol/l', () => {
    const rr = [v('07:00', 128, { kind: 'rr', v2: 82, when: 'in Ruhe' }), v('19:00', 135, { kind: 'rr', v2: 88 }), v('20:00', 130, { kind: 'rr' })];
    const [c] = curvesOf({ vitals: rr }, [T]);
    expect(c!.name).toBe('Blutdruck, oberer und unterer Wert');
    expect(c!.points.map((x) => [x.v, x.v2, x.rest])).toEqual([[128, 82, true], [135, 88, false]]);
    const z = [v('07:00', 90, { kind: 'zucker', when: 'nüchtern' }), v('12:00', 144, { kind: 'zucker' })];
    const [m] = curvesOf({ vitals: z, body: { mmol: true } }, [T]);
    expect(m!.unit).toBe('mmol/l'); expect(m!.points.map((x) => x.v)).toEqual([5, 8]);
    expect(pointText(m!, m!.points[0]!)).toBe('Sa., 19.12., 07:00: 5 mmol/l (nüchtern)');
  });
  it('beschriftet über mehrere Tage mit Datum und lange Zeiträume mit Monaten', () => {
    const day = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8)) / 60000;
    expect(ticksOf(day('2026-12-13') + 480, day(T) + 480).map((t) => t.label)).toEqual(['14.12.', '16.12.', '18.12.']);
    expect(ticksOf(day('2026-01-10'), day('2026-12-10')).map((t) => t.label).length).toBeLessThanOrEqual(5);
    expect(ticksOf(day('2026-01-10'), day('2026-12-10')).every((t) => /^[A-Za-zä]/.test(t.label))).toBe(true);
  });
  it('Überblick zeigt die Kurve in der Woche und am einzelnen Tag, mit Tastatur und Hilfe', () => {
    expect(over).toMatch(/x\.curves\?\.length \? x\.curves\.map/);
    expect(over).toMatch(/<OneDay[^>]*curves=/);
    expect(charts).toMatch(/role="slider"/); expect(charts).toMatch(/Messung für Messung/);
    expect(G.TOPICS.some((t) => t.id === 'ov-curve' && t.at === '.chart--time:not(.chart--energy)')).toBe(true); // A394: die Energie-Kurve hat ihr eigenes Thema
  });
});
